import { Geolocation } from "@capacitor/geolocation";
import { Motion } from "@capacitor/motion";

export async function getDeviceLocation() {
  const result = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 15000,
  });
  return {
    latitude: result.coords.latitude,
    longitude: result.coords.longitude,
  };
}

export function subscribeToAccelerometer(onReading) {
  return Motion.addListener("accel", (event) => {
    const reading = event.accelerationIncludingGravity ?? event.acceleration;
    if ([reading?.x, reading?.y, reading?.z].every(Number.isFinite)) {
      onReading({ x: reading.x, y: reading.y, z: reading.z });
    }
  });
}
