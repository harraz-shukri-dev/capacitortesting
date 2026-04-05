import { useState, useEffect } from 'react'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { Toast } from '@capacitor/toast';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Device } from '@capacitor/device';
import type { DeviceInfo } from '@capacitor/device';
import { Clipboard } from '@capacitor/clipboard';
import { Share } from '@capacitor/share';
import { Network } from '@capacitor/network';
import type { ConnectionStatus } from '@capacitor/network';

// Newer additions
import { Dialog } from '@capacitor/dialog';
import { Browser } from '@capacitor/browser';
import { ActionSheet } from '@capacitor/action-sheet';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

function App() {
  const [photo, setPhoto] = useState<string | undefined>();
  const [resultData, setResultData] = useState<any>(null);
  const [networkStatus, setNetworkStatus] = useState<ConnectionStatus | null>(null);
  const [notificationText, setNotificationText] = useState<string>('This is a custom notification!');
  
  // Motion State
  const [motionData, setMotionData] = useState<any>(null);
  const [isTrackingMotion, setIsTrackingMotion] = useState(false);

  // Monitor network status
  useEffect(() => {
    Network.getStatus().then(status => setNetworkStatus(status));
    const listener = Network.addListener('networkStatusChange', status => {
      setNetworkStatus(status);
    });
    return () => {
      listener.then(l => l.remove());
    };
  }, []);

  const clearResults = () => {
    setResultData(null);
    setPhoto(undefined);
    if (!isTrackingMotion) {
      setMotionData(null);
    }
  };

  const takePhoto = async () => {
    clearResults();
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt
      });
      setPhoto(image.webPath);
      setResultData({ format: image.format, saved: image.saved, path: image.webPath });
    } catch (e: any) {
      setResultData({ error: e.message });
    }
  };

  const getLocation = async () => {
    clearResults();
    try {
      const coordinates = await Geolocation.getCurrentPosition();
      setResultData({
        latitude: coordinates.coords.latitude,
        longitude: coordinates.coords.longitude,
        accuracy: coordinates.coords.accuracy,
        speed: coordinates.coords.speed
      });
    } catch (e: any) {
      setResultData({ error: 'Permission denied or location unavailable.' });
    }
  };

  const showToast = async () => {
    clearResults();
    await Toast.show({
      text: 'Hello from Capacitor!',
      duration: 'long'
    });
    setResultData({ status: 'Toast shown' });
  };

  // Upgraded Haptics to also shake the UI physically
  const triggerHaptics = async () => {
    clearResults();
    
    // Add a visual CSS shake effect to the body for a fun fallback
    document.body.classList.add('shake-fallback');
    setTimeout(() => {
       document.body.classList.remove('shake-fallback');
    }, 500);

    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
      setResultData({ status: 'Haptic feedback triggered (plus a visual shake!)' });
    } catch(e) {
      setResultData({ status: 'Haptics fallback: Visual shake triggered.' });
    }
  };

  const getDeviceInfo = async () => {
    clearResults();
    const info: DeviceInfo = await Device.getInfo();
    setResultData(info);
  };

  const copyToClipboard = async () => {
    clearResults();
    const textToCopy = `Capacitor is awesome! Copied at ${new Date().toLocaleTimeString()}`;
    await Clipboard.write({
      string: textToCopy
    });
    setResultData({ status: 'Copied to clipboard!', text: textToCopy });
    await Toast.show({ text: 'Copied to clipboard' });
  };

  const shareContent = async () => {
    clearResults();
    try {
      await Share.share({
        title: 'Check out Capacitor',
        text: 'This is a test of Capacitor sharing features',
        url: 'https://capacitorjs.com/',
        dialogTitle: 'Share with friends',
      });
      setResultData({ status: 'Share dialog opened/completed' });
    } catch (e: any) {
      setResultData({ error: 'Share API not supported on this browser/platform' });
    }
  };

  const showDialogAndActionSheet = async () => {
    clearResults();
    try {
      const { index } = await ActionSheet.showActions({
        title: 'Pick Dialog Type',
        message: 'What kind of native dialog do you want to test?',
        options: [
          { title: 'Standard Alert' },
          { title: 'Confirm Dialog' },
          { title: 'Prompt Dialog' },
        ],
      });

      if (index === 0) {
        await Dialog.alert({ title: 'Alert', message: 'This is an alert from Capacitor!' });
        setResultData({ status: 'Alert dismissed' });
      } else if (index === 1) {
        const { value } = await Dialog.confirm({ title: 'Confirm', message: 'Are you enjoying Capacitor?' });
        setResultData({ status: `Confirm user selection: ${value}` });
      } else if (index === 2) {
        const { value, cancelled } = await Dialog.prompt({ title: 'Prompt', message: 'What is your favorite color?' });
        setResultData({ status: `Prompt typed: ${value}, Cancelled: ${cancelled}` });
      }
    } catch (e: any) {
      setResultData({ error: e.message });
    }
  };

  const openAppBrowser = async () => {
    clearResults();
    await Browser.open({ url: 'https://capacitorjs.com/' });
    setResultData({ status: 'In-app browser opened! Make sure to close it.' });
  };

  const runLocalNotification = async () => {
    clearResults();
    try {
      let canSend = true;
      if (LocalNotifications.requestPermissions) {
        const perm = await LocalNotifications.requestPermissions();
        canSend = perm.display === 'granted';
      }
      
      if (canSend) {
        await LocalNotifications.schedule({
          notifications: [
            {
              title: "Capacitor Reminder",
              body: notificationText,
              id: 1,
              schedule: { at: new Date(Date.now() + 3000) }, // 3 seconds from now
            }
          ]
        });
        setResultData({ status: `Notification scheduled for 3s from now with text: "${notificationText}"` });
      } else {
         setResultData({ error: 'Permissions for notifications denied.' });
      }
    } catch (e: any) {
      setResultData({ error: 'Local Notifications failed (may not be supported on this platform/desktop browser combo).' });
    }
  };

  const testPreferences = async () => {
    clearResults();
    const testDate = new Date().toISOString();
    await Preferences.set({ key: 'last_test', value: testDate });
    const { value } = await Preferences.get({ key: 'last_test' });
    setResultData({ status: 'Local Preference saved and retrieved!', retrieved_value: value });
  };

  const testFilesystem = async () => {
    clearResults();
    try {
      const fileName = 'captest_demo.txt';
      const fileData = 'Capacitor automatically uses IndexedDB for Filesystem on the Web, and Native storage on mobile devices! 🚀';
      
      await Filesystem.writeFile({
        path: fileName,
        data: fileData,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      const result = await Filesystem.readFile({
        path: fileName,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      setResultData({ status: 'File written and successfully read!', contents: result.data as string });
    } catch (e: any) {
       setResultData({ error: 'Filesystem operation failed. ' + e.message });
    }
  };

  // --- NEW IOS/HARDWARE TESTS ---
  
  const iPhoneSpeechTest = () => {
    clearResults();
    if ('speechSynthesis' in window) {
      const msg = new SpeechSynthesisUtterance('Hey! Capacitor is awesome, and your iPhone is talking to you directly from the browser!');
      msg.rate = 0.9;
      msg.pitch = 1.1;
      window.speechSynthesis.speak(msg);
      setResultData({ status: 'Speech Synthesis initiated! Ensure your volume is up.' });
    } else {
      setResultData({ error: 'Text to Speech not supported.' });
    }
  };

  const handleOrientation = (event: any) => {
    setMotionData({
      compassAlpha: event.alpha ? event.alpha.toFixed(1) : 0,
      tiltFrontBack: event.beta ? event.beta.toFixed(1) : 0,
      tiltLeftRight: event.gamma ? event.gamma.toFixed(1) : 0
    });
  };

  const toggleGyroscope = async () => {
    clearResults();
    if (isTrackingMotion) {
      window.removeEventListener('deviceorientation', handleOrientation);
      setIsTrackingMotion(false);
      setResultData({ status: 'Gyroscope tracking stopped.' });
      return;
    }

    // iOS 13+ requires explicit explicit user permission click for Gyroscope
    if (typeof (DeviceOrientationEvent as any) !== 'undefined' && typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        if (permissionState === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation);
          setIsTrackingMotion(true);
          setResultData({ status: 'Tracking active... Tilt your phone around!' });
        } else {
          setResultData({ error: 'Gyroscope permission denied by the OS.' });
        }
      } catch (e: any) {
        setResultData({ error: e.message || 'Must be triggered by user action.' });
      }
    } else {
      window.addEventListener('deviceorientation', handleOrientation);
      setIsTrackingMotion(true);
      setResultData({ status: 'Tracking active... Tilt your phone around!' });
    }
  };

  const testBiometric = async () => {
    clearResults();
    if (!window.PublicKeyCredential) {
      setResultData({ error: 'WebAuthn / Biometrics are not supported on this device/browser.' });
      return;
    }

    try {
      // Prompt FaceID / TouchID / Passkey UI on iOS
      const publicKey: PublicKeyCredentialCreationOptions = {
          challenge: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
          rp: {
              name: "Capacitor Lab App",
              id: window.location.hostname
          },
          user: {
              id: new Uint8Array([1, 2, 3, 4]),
              name: "testuser",
              displayName: "Test User"
          },
          pubKeyCredParams: [{alg: -7, type: "public-key"}],
          authenticatorSelection: {
              authenticatorAttachment: "platform", // forces TouchID/FaceID/Windows Hello
              userVerification: "required"
          },
          timeout: 60000,
          attestation: "direct"
      };

      const credential = await navigator.credentials.create({ publicKey });
      if (credential) {
          setResultData({ status: 'Biometric Authenticated Successfully!', credentialId: credential.id });
      }
    } catch (err: any) {
      setResultData({ error: 'Biometric prompt failed or was cancelled by user: ' + err.message });
    }
  };

  return (
    <div className="app-container">
      <style>
        {`
          .shake-fallback {
            animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
            transform: translate3d(0, 0, 0);
          }
          @keyframes shake {
            10%, 90% { transform: translate3d(-1px, 0, 0); }
            20%, 80% { transform: translate3d(2px, 0, 0); }
            30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
            40%, 60% { transform: translate3d(4px, 0, 0); }
          }
        `}
      </style>
      <header>
        <h1>Capacitor Lab</h1>
        <p>Testing Native Web capabilities via PWA</p>
      </header>

      <div className="glass-card">
        <h2>Network Status</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '12px', height: '12px', borderRadius: '50%', 
            backgroundColor: networkStatus?.connected ? 'var(--success)' : 'var(--danger)' 
          }}></div>
          <span>{networkStatus?.connected ? `Connected (${networkStatus?.connectionType})` : 'Offline'}</span>
        </div>
      </div>

      {/* HARDWARE SENSORS & AI SECTION */}
      <div className="glass-card">
        <h2>Hardware & Audio</h2>
        <div className="action-grid">
          <button onClick={iPhoneSpeechTest} style={{ background: 'var(--accent-bg)', borderColor: 'var(--accent-hover)' }}>
            <span style={{ fontSize: '24px' }}>🗣️</span>
            Make Talk
          </button>
          <button onClick={toggleGyroscope} style={{ background: isTrackingMotion ? 'var(--danger)' : 'var(--bg-secondary)' }}>
            <span style={{ fontSize: '24px' }}>🧭</span>
            {isTrackingMotion ? 'Stop Gyro' : 'Gyroscope'}
          </button>
          <button onClick={testBiometric} style={{ background: 'var(--accent-bg)', borderColor: 'var(--accent-hover)' }}>
            <span style={{ fontSize: '24px' }}>👁️</span>
            Face ID
          </button>
        </div>

        {motionData && isTrackingMotion && (
           <div className="result-area" style={{ marginTop: '16px', fontSize: '15px' }}>
             <strong>Compass:</strong> \u00b0{motionData.compassAlpha}<br/>
             <strong>Front/Back Tilt:</strong> \u00b0{motionData.tiltFrontBack}<br/>
             <strong>Left/Right Tilt:</strong> \u00b0{motionData.tiltLeftRight}
           </div>
        )}
      </div>

      <div className="glass-card">
        <h2>Native Core</h2>
        <div className="action-grid">
          <button onClick={takePhoto}>
            <span style={{ fontSize: '24px' }}>📸</span>
            Camera
          </button>
          <button onClick={getLocation}>
            <span style={{ fontSize: '24px' }}>📍</span>
            Location
          </button>
          <button onClick={showToast}>
            <span style={{ fontSize: '24px' }}>🍞</span>
            Toast
          </button>
          <button onClick={triggerHaptics}>
            <span style={{ fontSize: '24px' }}>📳</span>
            Haptics
          </button>
          <button onClick={getDeviceInfo}>
            <span style={{ fontSize: '24px' }}>📱</span>
            Device
          </button>
          <button onClick={copyToClipboard}>
            <span style={{ fontSize: '24px' }}>📋</span>
            Clipboard
          </button>
          <button onClick={shareContent}>
            <span style={{ fontSize: '24px' }}>📤</span>
            Share
          </button>
        </div>
      </div>

      <div className="glass-card">
        <h2>Custom Push Notification</h2>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              value={notificationText} 
              onChange={(e) => setNotificationText(e.target.value)}
              style={{ 
                flex: 1, 
                padding: '12px', 
                borderRadius: 'var(--radius-sm)', 
                border: '1px solid var(--glass-border)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: '14px'
              }}
              placeholder="Notification message..."
            />
            <button onClick={runLocalNotification} style={{ padding: '0 20px', flexDirection: 'row' }}>
              Send 🔔
            </button>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Note: Ensure your OS allows notifications for your browser/app.</p>
        </div>

        <h2>Extended Capabilities</h2>
        <div className="action-grid">
          <button onClick={showDialogAndActionSheet}>
            <span style={{ fontSize: '24px' }}>💬</span>
            Dialogs
          </button>
          <button onClick={openAppBrowser}>
            <span style={{ fontSize: '24px' }}>🌐</span>
            Browser
          </button>
          <button onClick={testPreferences}>
            <span style={{ fontSize: '24px' }}>⚙️</span>
            Prefs DB
          </button>
          <button onClick={testFilesystem}>
            <span style={{ fontSize: '24px' }}>📁</span>
            Filesystem
          </button>
        </div>
      </div>

      {photo && (
        <div className="glass-card image-preview" style={{ marginTop: '0' }}>
          <img src={photo} alt="Captured from device" />
        </div>
      )}

      {resultData && !isTrackingMotion && (
        <div className="glass-card" style={{ marginTop: '0' }}>
          <div className="result-area" style={{ marginTop: '0' }}>
            {JSON.stringify(resultData, null, 2)}
          </div>
        </div>
      )}

      <footer className="footer">
        Built for Learning Capacitor JS
      </footer>
    </div>
  )
}

export default App
