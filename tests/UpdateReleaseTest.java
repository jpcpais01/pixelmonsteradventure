package com.jpcpais.wildkin;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;

public final class UpdateReleaseTest {
    private static void require(boolean valid) {
        if (!valid) throw new AssertionError();
    }

    private static void reject(UpdateRelease release, byte[] bytes) throws IOException {
        try {
            release.verify(new ByteArrayInputStream(bytes), null, null);
            throw new AssertionError("Accepted invalid APK");
        } catch (SecurityException expected) {
            // Expected a size or hash mismatch.
        }
    }

    public static void main(String[] args) throws Exception {
        byte[] apk = Files.readAllBytes(new File(args[0]).toPath());
        UpdateRelease release;
        if ("--live".equals(args[1])) {
            release = UpdateRelease.latest();
            ByteArrayOutputStream download = new ByteArrayOutputStream();
            release.download(download, null);
            require(Arrays.equals(apk, download.toByteArray()));
        } else {
            try (FileInputStream feed = new FileInputStream(args[1])) {
                release = new UpdateRelease(feed);
            }
        }
        require(release.code == Integer.parseInt(args[2]));
        int[] last = {-1};
        release.verify(new ByteArrayInputStream(apk), null, value -> {
            require(value > last[0] && value <= 100);
            last[0] = value;
        });
        require(last[0] == 100);
        reject(release, Arrays.copyOf(apk, apk.length - 1));
        reject(release, Arrays.copyOf(apk, apk.length + 1));
        apk[apk.length / 2] ^= 1;
        reject(release, apk);

        String data = "version=" + release.version + "\nbytes=" + release.bytes +
            "\nsha256=" + release.hash + "\nrevision=" + release.revision;
        for (String invalid : new String[]{data.replace(release.version, "1.0.1000"),
                data.replace(release.revision, "../bad"), data.replace(release.hash, "unknown"),
                data.replace("bytes=", "bytes=999999999"), data + " ".repeat(2048)}) {
            try {
                new UpdateRelease(new ByteArrayInputStream(invalid.getBytes(StandardCharsets.US_ASCII)));
                throw new AssertionError("Accepted invalid metadata");
            } catch (IOException expected) {
                // Invalid data must fail before any download starts.
            }
        }
        System.out.println("Verified " + release.version + " at " + release.revision +
            ". Rejected truncated, oversized and modified packages and invalid metadata.");
    }
}
