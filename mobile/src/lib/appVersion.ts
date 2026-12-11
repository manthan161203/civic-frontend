/**
 * The version a user can quote to support: the installed app's own version and build number on
 * a phone (EAS numbers builds remotely, so the build is only known to the binary), and the
 * version in the app config on the web, which has no build number.
 */

import * as Application from 'expo-application';
import Constants from 'expo-constants';

/** For example "Civic Seva v1.0.0 (build 12)". */
export function getAppVersionLabel(appName: string): string {
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? null;
  const build = Application.nativeBuildVersion;
  if (!version) return appName;
  return build ? `${appName} v${version} (build ${build})` : `${appName} v${version}`;
}
