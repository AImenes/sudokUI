/*
 * Copyright 2020 Google Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
package app.sudokui;

import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;



public class LauncherActivity
        extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    

    

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Setting an orientation crashes the app due to the transparent background on Android 8.0
        // Oreo and below. We only set the orientation on Oreo and above. This only affects the
        // splash screen and Chrome will still respect the orientation.
        // See https://github.com/GoogleChromeLabs/bubblewrap/issues/496 for details.
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        } else {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }
    }

    @Override
    protected Uri getLaunchingUrl() {
        // Get the original launch Url.
        Uri uri = super.getLaunchingUrl();

        // sudokUI, by hand (android/README.md, "The one hand edit"): every
        // sudokui.app address this app opens carries the marker, a link
        // tapped in another app included, so that page too says it plays
        // in the app from Google Play.
        uri = withPlayMarker(uri);

        return uri;
    }

    /** sudokUI: the marker the page reads (src/content/googlePlay.ts, PLAY_MARKER), and the site it rides on */
    static final String PLAY_MARKER = "from=play";
    static final String PLAY_HOST = "sudokui.app";

    /** sudokUI: a sudokui.app address with the marker at the end of its query; any other address, and one that has it, as it is */
    static Uri withPlayMarker(Uri uri) {
        if (uri == null || !"https".equalsIgnoreCase(uri.getScheme()) || !PLAY_HOST.equalsIgnoreCase(uri.getHost())) {
            return uri;
        }
        String query = queryWithPlayMarker(uri.getEncodedQuery());
        return query == null ? uri : uri.buildUpon().encodedQuery(query).build();
    }

    /** sudokUI: an encoded query (null for none) with the marker at its end, every other parameter as written; null when it has the marker already */
    static String queryWithPlayMarker(String query) {
        if (query == null || query.isEmpty()) {
            return PLAY_MARKER;
        }
        for (String param : query.split("&")) {
            if (PLAY_MARKER.equals(param)) {
                return null;
            }
        }
        return query.endsWith("&") ? query + PLAY_MARKER : query + "&" + PLAY_MARKER;
    }
}
