import { CameraEngine, ImageBuffer } from '@armagri/core';

export class WebCameraEngine implements CameraEngine {
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private streaming = false;

  async start(videoElement?: unknown): Promise<void> {
    if (this.streaming) return;

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      throw new Error('Camera access requires a secure context (HTTPS or localhost)');
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera hardware access is not supported by your browser');
    }

    if (videoElement instanceof HTMLVideoElement) {
      this.videoEl = videoElement;
    }

    // 5-second timeout wrapper around getUserMedia
    const getMediaPromise = navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error('Camera connection timed out after 5 seconds'));
      }, 5000);
    });

    try {
      this.stream = await Promise.race([getMediaPromise, timeoutPromise]);

      if (this.videoEl) {
        this.videoEl.srcObject = this.stream;
        await this.videoEl.play();
      }
      this.streaming = true;
    } catch (err: any) {
      this.stop();
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        throw new Error('Camera permission was denied. You can use the Native Camera or Gallery upload below.');
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        throw new Error('No camera hardware was detected on this device.');
      }
      throw err;
    }
  }

  stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {}
      });
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    this.streaming = false;
  }

  isStreaming(): boolean {
    return this.streaming;
  }

  async captureFrame(): Promise<ImageBuffer> {
    const canvas = document.createElement('canvas');
    let width = 224;
    let height = 224;

    if (this.videoEl && this.videoEl.videoWidth > 0) {
      width = this.videoEl.videoWidth;
      height = this.videoEl.videoHeight;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(this.videoEl, 0, 0, width, height);
        const imgData = ctx.getImageData(0, 0, width, height);
        return {
          width,
          height,
          data: imgData.data,
        };
      }
    }

    throw new Error('No active video frame available for capture');
  }
}
