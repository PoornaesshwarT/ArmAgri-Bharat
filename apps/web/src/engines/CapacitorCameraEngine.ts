import { CameraEngine, ImageBuffer } from '@armagri/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { WebCameraEngine } from './WebCameraEngine';

export class CapacitorCameraEngine implements CameraEngine {
  private fallbackEngine: WebCameraEngine = new WebCameraEngine();
  private streaming: boolean = false;

  async start(videoElement?: unknown): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      // In native mode, Camera plugin opens native camera dialog when user taps shutter
      this.streaming = true;
      return;
    }
    return this.fallbackEngine.start(videoElement);
  }

  stop(): void {
    this.streaming = false;
    this.fallbackEngine.stop();
  }

  isStreaming(): boolean {
    if (Capacitor.isNativePlatform()) {
      return this.streaming;
    }
    return this.fallbackEngine.isStreaming();
  }

  async captureFrame(): Promise<ImageBuffer> {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.Base64,
          source: CameraSource.Camera,
        });

        if (!photo.base64String) {
          throw new Error('No photo data returned from native camera');
        }

        // Convert base64 to ImageBuffer
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width || 224;
            canvas.height = img.height || 224;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Cannot create 2D canvas context'));
              return;
            }
            ctx.drawImage(img, 0, 0);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            resolve({
              width: canvas.width,
              height: canvas.height,
              data: imgData.data,
            });
          };
          img.onerror = (e) => reject(new Error('Failed to load captured photo: ' + e));
          img.src = `data:image/${photo.format || 'jpeg'};base64,${photo.base64String}`;
        });
      } catch (err) {
        console.warn('Capacitor Camera plugin error, falling back to WebCameraEngine:', err);
      }
    }

    return this.fallbackEngine.captureFrame();
  }
}
