package com.comedy302.sensiblestars;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Journal EXPORT on Android. The system web view has no navigator.share, so the web
 * code (shareTextFile in src/platform/web/external.ts) calls this instead: it writes the
 * text to a file in the app's own cache and opens the system share sheet on it. Nothing
 * is sent anywhere unless the person picks a destination in that sheet.
 */
@CapacitorPlugin(name = "ShareFile")
public class ShareFilePlugin extends Plugin {

    @PluginMethod
    public void share(PluginCall call) {
        String text = call.getString("text");
        String name = call.getString("name", "export.txt");
        if (text == null) {
            call.reject("No text to share");
            return;
        }
        // The name becomes a file name: keep it to a plain one.
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
        try {
            Context context = getContext();
            File dir = new File(context.getCacheDir(), "share");
            if (!dir.isDirectory() && !dir.mkdirs()) {
                call.reject("Could not make the share folder");
                return;
            }
            File file = new File(dir, safe);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
            }
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri(safe, uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not share the file", e);
        }
    }
}
