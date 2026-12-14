import { getSeed } from "@/lib/mock-data";
import {
  useActivityStore,
  useAppointmentsStore,
  useBedsStore,
  useBillingStore,
  useDepartmentsStore,
  useDoctorsStore,
  usePatientsStore,
  useRecordsStore,
  useStaffStore,
} from "@/stores";

/** Restores all hospital data to the initial demo dataset (accounts are kept). */
export function resetDemoData(): void {
  usePatientsStore.getState().reset();
  useDoctorsStore.getState().reset();
  useAppointmentsStore.getState().reset();
  useDepartmentsStore.getState().reset();
  useBedsStore.getState().reset();
  useRecordsStore.getState().reset();
  useStaffStore.getState().reset();
  useBillingStore.getState().reset();
  useActivityStore.setState({ items: getSeed().activities });
}

/** Resizes an image file to a small square data URL suitable for localStorage. */
export function fileToAvatar(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Image must be smaller than 5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("The selected file is not a valid image."));
      img.onload = () => {
        const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        if (!side) {
          reject(new Error("The selected image has no readable size."));
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Image processing is not supported in this browser."));
          return;
        }
        // JPEG has no alpha channel: paint white first so transparent PNGs don't turn black.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          ctx.drawImage(img, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          reject(new Error("Could not process this image."));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
