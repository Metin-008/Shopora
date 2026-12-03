import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { ComponentRef, RefObject, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { isValidEmail } from '@/utils/email';

type Mode = 'login' | 'register' | 'forgot';
type IconName = React.ComponentProps<typeof Ionicons>['name'];
type FormKey = 'firstName' | 'lastName' | 'phone' | 'email' | 'password' | 'confirm';
type FormErrors = Partial<Record<FormKey | 'terms' | 'general', string>>;
type TextInputHandle = ComponentRef<typeof TextInput>;

const formatPhone = (value: string) => {
  const raw = value.replace(/\D/g, '');
  const local = raw.startsWith('994') ? raw.slice(3) : raw.startsWith('0') ? raw.slice(1) : raw;
  const normalized = `994${local}`.slice(0, 12);
  return `+${normalized.slice(0, 3)}${normalized.length > 3 ? ` ${normalized.slice(3, 5)}` : ''}${normalized.length > 5 ? ` ${normalized.slice(5, 8)}` : ''}${normalized.length > 8 ? ` ${normalized.slice(8, 10)}` : ''}${normalized.length > 10 ? ` ${normalized.slice(10, 12)}` : ''}`;
};

export function AuthScreen({ mode }: { mode: Mode }) {
  const { login, register, resetPassword, showToast, isAuthenticated, authReady } = useShop();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '+994', email: '', password: '', confirm: '' });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const lastNameRef = useRef<TextInputHandle>(null);
  const phoneRef = useRef<TextInputHandle>(null);
  const emailRef = useRef<TextInputHandle>(null);
  const passwordRef = useRef<TextInputHandle>(null);
  const confirmRef = useRef<TextInputHandle>(null);

  const content = useMemo(() => ({
    login: { eyebrow: 'YENİDƏN XOŞ GƏLDİN', title: 'Hesabına daxil ol', subtitle: 'Sifarişlərin və seçilmişlərin səni gözləyir.', button: 'Daxil ol' },
    register: { eyebrow: 'SHOPORA-A QOŞUL', title: 'Yeni hesab yarat', subtitle: 'Bir neçə saniyəyə alış-verişə başla.', button: 'Hesab yarat' },
    forgot: { eyebrow: 'HESABI BƏRPA ET', title: 'Yeni şifrə təyin et', subtitle: 'Qeydiyyat e-poçtunu yaz və yeni şifrə seç.', button: 'Şifrəni yenilə' },
  })[mode], [mode]);

  if (!authReady) return <SafeAreaView style={styles.loading}><ActivityIndicator size="large" color={colors.primary} /></SafeAreaView>;
  if (isAuthenticated) return <Redirect href="/profile" />;

  const set = (key: FormKey, value: string) => {
    setErrors((current) => ({ ...current, [key]: undefined, general: undefined }));
    setForm((current) => ({ ...current, [key]: value }));
  };

  const validate = () => {
    const next: FormErrors = {};
    if (mode === 'register') {
      if (form.firstName.trim().length < 2) next.firstName = 'Ən az 2 hərf yaz';
      if (form.lastName.trim().length < 2) next.lastName = 'Ən az 2 hərf yaz';
      if (form.phone.replace(/\D/g, '').length !== 12) next.phone = 'Nümunə: +994 50 123 45 67';
    }
    if (mode === 'login') {
      if (!isValidEmail(form.email)) next.email = 'E-poçt @gmail.com, @google.com və ya @icloud.com ilə bitməlidir';
      if (!form.password.trim()) next.password = 'Şifrəni yaz';
    } else {
      if (!isValidEmail(form.email)) next.email = 'E-poçt @gmail.com, @google.com və ya @icloud.com ilə bitməlidir';
      if (form.password.length < 8) next.password = 'Şifrə ən az 8 simvol olmalıdır';
      else if (!/[A-Z]/.test(form.password)) next.password = 'Ən az 1 böyük hərf əlavə et';
      else if (!/\d/.test(form.password)) next.password = 'Ən az 1 rəqəm əlavə et';
    }
    if (mode !== 'login' && form.password !== form.confirm) next.confirm = 'Şifrələr eyni deyil';
    if (mode === 'register' && !acceptedTerms) next.terms = 'Davam etmək üçün şərtləri təsdiqlə';
    return next;
  };

  const submit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) return setErrors(validationErrors);
    setLoading(true);
    try {
      const result = mode === 'login'
        ? await login(form.email, form.password)
        : mode === 'register'
          ? await register(form.firstName, form.lastName, form.phone, form.email, form.password)
          : await resetPassword(form.email, form.password);
      if (!result.ok) return setErrors({ general: result.message ?? 'Əməliyyat tamamlanmadı' });
      if (mode === 'forgot') {
        showToast('Şifrən uğurla yeniləndi');
        router.replace('/login');
      } else {
        showToast(mode === 'register' ? 'Shopora hesabın hazırdır' : 'Xoş gəldin!');
        router.replace('/profile');
      }
    } catch {
      setErrors({ general: 'Gözlənilməz xəta baş verdi. Yenidən yoxla.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} enabled={Platform.OS === 'ios'} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="always" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} removeClippedSubviews={false} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')}><Ionicons name="arrow-back" size={21} color={colors.text} /></TouchableOpacity>
            <View style={styles.secure}><Ionicons name="sparkles" size={15} color={colors.primary} /><Text style={styles.secureText}>Rahat və sürətli</Text></View>
          </View>
          <View style={styles.brandMark}><Image source={require('../assets/images/shopora-mark.png')} resizeMode="contain" fadeDuration={0} style={styles.brandImage} /></View>
          <Text style={styles.eyebrow}>{content.eyebrow}</Text>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.subtitle}>{content.subtitle}</Text>

          <View style={styles.card}>
            {mode === 'register' && <View style={styles.nameRow}>
              <View style={styles.half}><Field icon="person-outline" label="Ad" value={form.firstName} onChangeText={(value) => set('firstName', value)} placeholder="Adın" autoComplete="name-given" textContentType="givenName" returnKeyType="next" onSubmitEditing={() => lastNameRef.current?.focus()} blurOnSubmit={false} error={errors.firstName} /></View>
              <View style={styles.half}><Field inputRef={lastNameRef} icon="person-outline" label="Soyad" value={form.lastName} onChangeText={(value) => set('lastName', value)} placeholder="Soyadın" autoComplete="name-family" textContentType="familyName" returnKeyType="next" onSubmitEditing={() => phoneRef.current?.focus()} blurOnSubmit={false} error={errors.lastName} /></View>
            </View>}
            {mode === 'register' && <Field inputRef={phoneRef} icon="call-outline" label="Telefon nömrəsi" value={form.phone} onChangeText={(value) => set('phone', formatPhone(value))} onFocus={() => { if (!form.phone.startsWith('+994')) set('phone', '+994'); }} placeholder="+994 50 123 45 67" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} blurOnSubmit={false} error={errors.phone} />}
            <Field inputRef={emailRef} icon="mail-outline" label="E-poçt" value={form.email} onChangeText={(value) => set('email', value.trimStart())} placeholder="ad@gmail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} blurOnSubmit={false} error={errors.email} />
            <PasswordField inputRef={passwordRef} label={mode === 'forgot' ? 'Yeni şifrə' : 'Şifrə'} value={form.password} onChangeText={(value) => set('password', value)} visible={visible} onToggle={() => setVisible((value) => !value)} error={errors.password} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} returnKeyType={mode === 'login' ? 'done' : 'next'} onSubmitEditing={() => mode === 'login' ? submit() : confirmRef.current?.focus()} />
            {mode !== 'login' && <PasswordField inputRef={confirmRef} label="Şifrəni təkrarla" value={form.confirm} onChangeText={(value) => set('confirm', value)} visible={confirmVisible} onToggle={() => setConfirmVisible((value) => !value)} error={errors.confirm} autoComplete="new-password" returnKeyType="done" onSubmitEditing={submit} />}
            {mode === 'login' && <TouchableOpacity style={styles.forgot} onPress={() => router.push('/forgot-password')}><Text style={styles.forgotText}>Şifrəni unutmusansa?</Text></TouchableOpacity>}
            {mode === 'register' && <TouchableOpacity style={styles.termsRow} activeOpacity={0.75} onPress={() => { setAcceptedTerms((value) => !value); setErrors((current) => ({ ...current, terms: undefined })); }}><View style={[styles.checkbox, acceptedTerms && styles.checkboxActive]}>{acceptedTerms && <Ionicons name="checkmark" size={15} color={colors.white} />}</View><Text style={styles.termsText}><Text style={styles.termsLink}>İstifadə şərtləri</Text> və <Text style={styles.termsLink}>Məxfilik siyasəti</Text> ilə razıyam.</Text></TouchableOpacity>}
            {!!errors.terms && <Text style={styles.termsError}>{errors.terms}</Text>}
            {!!errors.general && <View style={styles.error}><Ionicons name="alert-circle" size={18} color={colors.danger} /><Text style={styles.errorText}>{errors.general}</Text></View>}
            <TouchableOpacity style={[styles.submit, loading && styles.disabled]} onPress={submit} disabled={loading} activeOpacity={0.85}>
              {loading ? <ActivityIndicator color={colors.white} /> : <><Text style={styles.submitText}>{content.button}</Text><Ionicons name="arrow-forward" size={19} color={colors.white} /></>}
            </TouchableOpacity>
            {mode !== 'login' && <View style={styles.passwordHint}><Ionicons name="information-circle-outline" size={16} color={colors.primary} /><Text style={styles.hintText}>Ən az 8 simvol, 1 böyük hərf və 1 rəqəm istifadə et.</Text></View>}
          </View>

          <View style={styles.switchRow}><Text style={styles.switchCopy}>{mode === 'login' ? 'Hesabın yoxdur?' : 'Artıq hesabın var?'}</Text><TouchableOpacity onPress={() => router.replace(mode === 'login' ? '/register' : '/login')}><Text style={styles.switchLink}>{mode === 'login' ? 'Qeydiyyatdan keç' : 'Daxil ol'}</Text></TouchableOpacity></View>
          {mode !== 'register' && <Text style={styles.legal}>Davam etməklə Shopora-nın İstifadə şərtləri və Məxfilik siyasətini qəbul etmiş olursan.</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ icon, label, error, inputRef, ...props }: { icon: IconName; label: string; error?: string; inputRef?: RefObject<TextInputHandle | null> } & React.ComponentProps<typeof TextInput>) {
  return <View style={styles.fieldGroup}><Text style={styles.label}>{label}</Text><View style={[styles.inputWrap, !!error && styles.inputError]}><View style={styles.fieldIcon}><Ionicons name={icon} size={17} color={colors.primary} /></View><TextInput ref={inputRef} {...props} autoComplete="off" textContentType="none" importantForAutofill="no" placeholderTextColor="#A29DB1" selectionColor={colors.primary} style={styles.input} /></View>{!!error && <Text style={styles.fieldError}>{error}</Text>}</View>;
}

function PasswordField({ label, value, onChangeText, visible, onToggle, error, autoComplete, inputRef, returnKeyType, onSubmitEditing }: { label: string; value: string; onChangeText: (value: string) => void; visible: boolean; onToggle: () => void; error?: string; autoComplete: 'current-password' | 'new-password'; inputRef?: RefObject<TextInputHandle | null>; returnKeyType: 'next' | 'done'; onSubmitEditing: () => void }) {
  return <View style={styles.fieldGroup}><Text style={styles.label}>{label}</Text><View style={[styles.inputWrap, !!error && styles.inputError]}><View style={styles.fieldIcon}><Ionicons name="lock-closed-outline" size={17} color={colors.primary} /></View><TextInput ref={inputRef} value={value} onChangeText={onChangeText} secureTextEntry={!visible} placeholder="Ən az 8 simvol" placeholderTextColor="#A29DB1" autoCapitalize="none" autoCorrect={false} autoComplete="off" importantForAutofill="no" returnKeyType={returnKeyType} blurOnSubmit={returnKeyType === 'done'} onSubmitEditing={onSubmitEditing} selectionColor={colors.primary} style={styles.input} /><TouchableOpacity style={styles.eyeButton} onPress={onToggle} hitSlop={8}><Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} /></TouchableOpacity></View>{!!error && <Text style={styles.fieldError}>{error}</Text>}</View>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }, safe: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 }, scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 72 },
  topRow: { marginTop: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, back: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, secure: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, backgroundColor: colors.secondary }, secureText: { fontSize: 9, color: colors.primary, fontWeight: '800' },
  brandMark: { marginTop: 27, width: 72, height: 72, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DED7FF', alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: .18, shadowRadius: 18, shadowOffset: { width: 0, height: 7 }, elevation: 7 }, brandImage: { width: 64, height: 64 }, eyebrow: { color: colors.primary, fontWeight: '900', fontSize: 9, letterSpacing: 1.7, marginTop: 20 }, title: { color: colors.text, fontSize: 30, fontWeight: '900', letterSpacing: -1.1, marginTop: 7 }, subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, maxWidth: 310 },
  card: { marginTop: 22, padding: 18, borderRadius: 27, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, shadowColor: '#3D2C82', shadowOpacity: .09, shadowRadius: 20, shadowOffset: { width: 0, height: 9 }, elevation: 5 }, nameRow: { flexDirection: 'row', gap: 10 }, half: { flex: 1 }, fieldGroup: { marginBottom: 14 }, label: { color: colors.text, fontSize: 10, fontWeight: '800', marginBottom: 7, marginLeft: 2 }, inputWrap: { minHeight: 56, paddingHorizontal: 10, borderRadius: 18, backgroundColor: '#FAF9FD', borderWidth: 1.2, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 9 }, inputFocused: { backgroundColor: colors.white, borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: .1, shadowRadius: 7, elevation: 2 }, inputError: { borderColor: '#F1A2A5', backgroundColor: '#FFF9F9' }, fieldIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, fieldIconFocused: { backgroundColor: colors.primary }, input: { flex: 1, color: colors.text, fontSize: 12, paddingVertical: 15, minWidth: 0 }, eyeButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }, fieldError: { color: colors.danger, fontSize: 9, fontWeight: '700', marginTop: 5, marginLeft: 4 }, forgot: { alignSelf: 'flex-end', marginTop: -3, paddingVertical: 7 }, forgotText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 3 }, checkbox: { width: 21, height: 21, borderRadius: 7, borderWidth: 1.5, borderColor: '#C9C2DA', backgroundColor: '#FAF9FD', alignItems: 'center', justifyContent: 'center' }, checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary }, termsText: { flex: 1, color: colors.muted, fontSize: 9, lineHeight: 14 }, termsLink: { color: colors.primary, fontWeight: '800' }, termsError: { color: colors.danger, fontSize: 9, fontWeight: '700', marginTop: 5, marginLeft: 30 }, error: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8, padding: 11, borderRadius: 13, backgroundColor: '#FFF0F0' }, errorText: { flex: 1, color: colors.danger, fontSize: 10, lineHeight: 14, fontWeight: '700' }, submit: { height: 56, borderRadius: 18, backgroundColor: colors.primary, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 14, shadowColor: colors.primary, shadowOpacity: .25, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5 }, disabled: { opacity: .65 }, submitText: { color: colors.white, fontWeight: '900', fontSize: 12 }, passwordHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }, hintText: { flex: 1, color: colors.muted, fontSize: 9, lineHeight: 13 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 22 }, switchCopy: { color: colors.muted, fontSize: 11 }, switchLink: { color: colors.primary, fontSize: 11, fontWeight: '900' }, legal: { textAlign: 'center', color: '#9B97A8', fontSize: 8, lineHeight: 13, marginTop: 17, paddingHorizontal: 30 },
});
