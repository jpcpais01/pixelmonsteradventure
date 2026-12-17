package com.jpcpais.wildkin;

import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

// Google blocks OAuth inside embedded WebViews. Use Android's account picker,
// passing the short-lived ID token directly to Firebase Auth in the game.
@CapacitorPlugin(name = "GoogleAccount")
public class GoogleAccountPlugin extends Plugin {
    @PluginMethod
    public void signIn(PluginCall call) {
        String client = call.getString("clientId");
        if (client == null || !client.endsWith(".apps.googleusercontent.com")) {
            call.reject("Missing Google web client ID");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(new GetSignInWithGoogleOption.Builder(client).build()).build();
                CredentialManager.create(getActivity()).getCredentialAsync(getActivity(), request, null,
                    androidx.core.content.ContextCompat.getMainExecutor(getActivity()),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override public void onResult(GetCredentialResponse response) {
                            try {
                                GoogleIdTokenCredential credential = GoogleIdTokenCredential.createFrom(
                                    response.getCredential().getData());
                                JSObject result = new JSObject();
                                result.put("token", credential.getIdToken());
                                call.resolve(result);
                            } catch (Exception e) {
                                call.reject("Invalid Google credential");
                            }
                        }
                        @Override public void onError(GetCredentialException e) {
                            call.reject("Google sign-in cancelled or unavailable");
                        }
                    });
            } catch (Exception e) {
                call.reject("Google sign-in unavailable");
            }
        });
    }
}
