import { Alert, AlertButton, AlertOptions } from 'react-native';
import { localizeRuntimeText } from '@/constants/i18n';

export const LocalizedAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    Alert.alert(
      localizeRuntimeText(title),
      message ? localizeRuntimeText(message) : undefined,
      buttons?.map((button) => ({ ...button, text: button.text ? localizeRuntimeText(button.text) : button.text })),
      options,
    );
  },
};
