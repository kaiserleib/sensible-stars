package com.comedy302.sensiblestars;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The app's own plugin (Journal EXPORT); it must be registered before the bridge starts.
        registerPlugin(ShareFilePlugin.class);
        super.onCreate(savedInstanceState);
        // Keep Android Autofill out of the web view. With it on, the system web view asks
        // Google's autofill service (content-autofill.googleapis.com) what kind of form it
        // is looking at the first time a text field takes focus: a network request made
        // in the app's name. The app sends nothing, so the fields opt out; a name or a
        // journal page is nothing a password manager should be offering to fill anyway.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getBridge().getWebView().setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }
    }
}
