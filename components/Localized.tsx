import { forwardRef, ReactNode } from 'react';
import { Text, TextInput, TextInputInstance, TextInputProps, TextProps } from 'react-native';
import { useShop } from '@/context/ShopContext';
import { localizeText } from '@/constants/i18n';

const localizeChildren = (children: ReactNode, language: ReturnType<typeof useShop>['language']): ReactNode => {
  if (typeof children === 'string') return localizeText(language, children);
  if (Array.isArray(children)) return children.map((child) => localizeChildren(child, language));
  return children;
};

export function LocalizedText({ children, ...props }: TextProps) {
  const { language } = useShop();
  return <Text {...props}>{localizeChildren(children, language)}</Text>;
}

export const LocalizedTextInput = forwardRef<TextInputInstance, TextInputProps>(function LocalizedTextInput({ placeholder, ...props }, ref) {
  const { language } = useShop();
  return <TextInput ref={ref} {...props} placeholder={placeholder ? localizeText(language, placeholder) : placeholder} />;
});
