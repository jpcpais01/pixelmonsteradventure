package com.jpcpais.wildkin;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "WildlandsUpdates")
public class UpdatesPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private UpdateRelease release;

    private File apk() {
        return new File(getContext().getCacheDir(), "updates/Wildlands.apk");
    }

    private static long code(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    private static Signature[] signers(PackageInfo info) {
        if (Build.VERSION.SDK_INT < 28) return info.signatures;
        return info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
    }

    private void checkPackage(File file) throws PackageManager.NameNotFoundException {
        PackageManager manager = getContext().getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES
            : PackageManager.GET_SIGNATURES;
        PackageInfo installed = manager.getPackageInfo(getContext().getPackageName(), flags);
        PackageInfo candidate = manager.getPackageArchiveInfo(file.getPath(), flags);
        Signature[] expected = signers(installed);
        if (candidate == null || !installed.packageName.equals(candidate.packageName)
                || code(candidate) != release.code || code(candidate) <= code(installed)
                || !release.version.equals(candidate.versionName) || expected == null
                || expected.length == 0 || !Arrays.equals(expected, signers(candidate))) {
            throw new SecurityException("Untrusted package");
        }
    }

    private void verifyCached(File file) throws Exception {
        try (FileInputStream input = new FileInputStream(file)) {
            release.verify(input, null, null);
        }
        checkPackage(file);
    }

    @PluginMethod
    public void check(PluginCall call) {
        worker.execute(() -> {
            release = null;
            try {
                UpdateRelease latest = UpdateRelease.latest();
                PackageInfo installed = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
                boolean available = latest.code > code(installed);
                File file = apk();
                boolean ready = false;
                if (available) {
                    release = latest;
                    if (file.isFile()) {
                        try {
                            verifyCached(file);
                            ready = true;
                        } catch (Exception stale) {
                            file.delete();
                        }
                    }
                } else {
                    file.delete();
                }
                JSObject result = new JSObject();
                result.put("available", available);
                result.put("version", latest.version);
                result.put("bytes", latest.bytes);
                result.put("ready", ready);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Cannot check for updates", "CHECK");
            }
        });
    }

    @PluginMethod
    public void download(PluginCall call) {
        worker.execute(() -> {
            if (release == null) {
                call.reject("Check again", "CHECK");
                return;
            }
            File dest = apk();
            File dir = dest.getParentFile();
            File temp = new File(dir, "download.part.apk");
            try {
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cache unavailable");
                try (FileOutputStream stream = new FileOutputStream(temp)) {
                    release.download(stream, percent -> {
                        JSObject data = new JSObject();
                        data.put("percent", percent);
                        notifyListeners("progress", data);
                    });
                }
                checkPackage(temp);
                if (!temp.renameTo(dest)) throw new IOException("Cache unavailable");
                call.resolve();
            } catch (SecurityException e) {
                call.reject("Unverified APK", "VERIFY");
            } catch (Exception e) {
                call.reject("Could not download update", "DOWNLOAD");
            } finally {
                temp.delete();
            }
        });
    }

    private boolean allowed() {
        return Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void install(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (allowed()) {
                    launchInstaller(call);
                } else {
                    Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName()));
                    startActivityForResult(call, settings, "permissionResult");
                }
            } catch (RuntimeException e) {
                call.reject("Cannot open Android settings", "PERMISSION");
            }
        });
    }

    @ActivityCallback
    private void permissionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (allowed()) launchInstaller(call);
        else call.reject("Install permission required", "PERMISSION");
    }

    private void launchInstaller(PluginCall call) {
        worker.execute(() -> {
            File file = apk();
            try {
                if (release == null) throw new IOException("No update selected");
                verifyCached(file);
            } catch (Exception e) {
                call.reject("Check again", "VERIFY");
                return;
            }
            getActivity().runOnUiThread(() -> {
                try {
                    Uri uri = FileProvider.getUriForFile(getContext(),
                        getContext().getPackageName() + ".fileprovider", file);
                    Intent intent = new Intent(Intent.ACTION_VIEW)
                        .setDataAndType(uri, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    getActivity().startActivity(intent);
                    // Android owns the confirmation. The user can also cancel it.
                    call.resolve();
                } catch (RuntimeException e) {
                    call.reject("Cannot start Android installer", "INSTALL");
                }
            });
        });
    }

    @Override
    protected void handleOnDestroy() {
        worker.shutdownNow();
    }
}
