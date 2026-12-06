import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

export async function openProductCamera(showMessage: (message: string) => void, category = '') {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    showMessage('Kameranı açmaq üçün icazə lazımdır');
    return;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: .82 });
  if (!result.canceled) router.push({ pathname: '/search', params: { image: result.assets[0].uri, category } });
}
