# Ajoute la bulle au projet Android généré par Capacitor.
import shutil, pathlib
java = pathlib.Path("android/app/src/main/java/com/boubou/mabel")
for name in ("MainActivity.java", "BubbleService.java"):
    shutil.copy("android-bubble/" + name, java / name)
m = pathlib.Path("android/app/src/main/AndroidManifest.xml")
x = m.read_text()
perms = ["SYSTEM_ALERT_WINDOW", "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE", "POST_NOTIFICATIONS"]
x = x.replace("</manifest>", "".join(f'    <uses-permission android:name="android.permission.{p}" />\n' for p in perms) + "</manifest>")
x = x.replace("</application>", '''    <service android:name=".BubbleService" android:exported="false" android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="Bulle de chat flottante" />
        </service>
    </application>''')
assert "BubbleService" in x
m.write_text(x)
