package com.jpcpais.wildkin;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Properties;
import java.util.function.IntConsumer;
import javax.net.ssl.HttpsURLConnection;

/** Only the repository revision can vary. Neither the WebView nor the feed
 * supplies a URL, a local path, an Android intent or an application ID. */
final class UpdateRelease {
    private static final String ROOT =
        "https://raw.githubusercontent.com/jpcpais01/pixelmonsteradventure/";
    final String version;
    final int code;
    final int bytes;
    final String revision;
    final String hash;

    UpdateRelease(InputStream input) throws IOException {
        ByteArrayOutputStream data = new ByteArrayOutputStream();
        byte[] chunk = new byte[1024];
        for (int n; (n = input.read(chunk)) != -1; ) {
            if (data.size() + n > 2048) throw new IOException("Oversized update feed");
            data.write(chunk, 0, n);
        }
        Properties feed = new Properties();
        feed.load(new ByteArrayInputStream(data.toByteArray()));
        version = feed.getProperty("version", "");
        revision = feed.getProperty("revision", "");
        hash = feed.getProperty("sha256", "");
        String size = feed.getProperty("bytes", "");
        if (!version.matches("[0-9]{1,3}([.][0-9]{1,3}){2}") ||
            !revision.matches("[0-9a-f]{40}") || !hash.matches("[0-9a-f]{64}") ||
            !size.matches("[1-9][0-9]{0,8}")) throw new IOException("Invalid update feed");
        bytes = Integer.parseInt(size);
        if (bytes > 128 * 1024 * 1024) throw new IOException("Oversized APK");
        // Matches the versionCode formula in android/app/build.gradle.
        String[] parts = version.split("[.]");
        code = Integer.parseInt(parts[0]) * 1000000 + Integer.parseInt(parts[1]) * 1000
            + Integer.parseInt(parts[2]);
    }

    private static HttpsURLConnection open(String path) throws IOException {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(ROOT + path).openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setUseCaches(false);
        connection.setConnectTimeout(12000);
        connection.setReadTimeout(20000);
        connection.setRequestProperty("Accept-Encoding", "identity");
        connection.setRequestProperty("Cache-Control", "no-cache");
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Update unavailable");
            return connection;
        } catch (IOException e) {
            connection.disconnect();
            throw e;
        }
    }

    static UpdateRelease latest() throws IOException {
        HttpsURLConnection connection = open("android-downloads/update.properties");
        try (InputStream input = connection.getInputStream()) {
            return new UpdateRelease(input);
        } finally {
            connection.disconnect();
        }
    }

    void download(OutputStream output, IntConsumer progress) throws IOException {
        HttpsURLConnection connection = open(revision + "/Wildlands.apk");
        try (InputStream input = connection.getInputStream()) {
            verify(input, output, progress);
        } finally {
            connection.disconnect();
        }
    }

    void verify(InputStream input, OutputStream output, IntConsumer progress) throws IOException {
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new AssertionError(e);
        }
        int total = 0, previous = -1;
        byte[] chunk = new byte[65536];
        for (int n; (n = input.read(chunk)) != -1; ) {
            if (Thread.currentThread().isInterrupted()) throw new IOException("Interrupted");
            total += n;
            if (total > bytes) throw new SecurityException("Unexpected file size");
            digest.update(chunk, 0, n);
            if (output != null) output.write(chunk, 0, n);
            int percent = (int) (total * 100L / bytes);
            if (progress != null && previous != percent) {
                progress.accept(percent);
                previous = percent;
            }
        }
        StringBuilder actual = new StringBuilder();
        for (byte b : digest.digest()) actual.append(Integer.toHexString((b & 255) + 256).substring(1));
        if (total != bytes || !hash.contentEquals(actual)) throw new SecurityException("Invalid APK");
    }
}
