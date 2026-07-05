import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  Send,
  LogIn,
  RefreshCw,
  Droplets,
} from 'lucide-react-native';
import { useAuth } from '../src/auth/AuthContext';
import { authService } from '../src/api/services';
import { setToken, setStoredUser } from '../src/api/storage';
import { isValidEmail } from '../src/lib/format';
import { colors, radius, spacing, type, shadow } from '../src/theme';

type Tab = 'password' | 'otp';
type View_ = 'login' | 'forgot' | 'forgot-otp' | 'forgot-done';

export default function LoginScreen() {
  const { login, loginWithSession } = useAuth();

  const [tab, setTab] = useState<Tab>('password');
  const [view, setView] = useState<View_>('login');

  // password login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // otp login
  const [otpStep, setOtpStep] = useState<'email' | 'code'>('email');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // forgot
  const [fpEmail, setFpEmail] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpNew, setFpNew] = useState('');
  const [fpLoading, setFpLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handlePasswordLogin = async () => {
    if (!email || !password) return;
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address (e.g. you@company.com).');
      return;
    }
    setError(null);
    setPwdLoading(true);
    try {
      await login(email, password);
      // Navigation handled by root layout once isAuthenticated flips.
    } catch (e: any) {
      setError(e?.message || 'Login failed. Check your credentials.');
    } finally {
      setPwdLoading(false);
    }
  };

  const requestOtp = async (resend = false) => {
    if (!otpEmail) return;
    if (!isValidEmail(otpEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setNotice(null);
    setError(null);
    setOtpLoading(true);
    try {
      const res = await authService.requestOtp(otpEmail);
      if (res.wait_seconds) {
        setCooldown(res.wait_seconds);
        setNotice(`Please wait ${res.wait_seconds}s before requesting again.`);
        setOtpStep('code');
        return;
      }
      setNotice(resend ? 'New OTP sent.' : 'OTP sent — check your email.');
      setCooldown(60);
      setOtpStep('code');
    } catch (e: any) {
      setError(e?.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otpCode.length !== 6) return;
    setError(null);
    setOtpLoading(true);
    try {
      const res = await authService.verifyOtp(otpEmail, otpCode);
      await loginWithSession(res.access_token, res.user, res.token_expiry);
    } catch (e: any) {
      setOtpCode('');
      setError(e?.message || 'Invalid or expired OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const sendReset = async () => {
    if (!fpEmail) return;
    if (!isValidEmail(fpEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setNotice(null);
    setError(null);
    setFpLoading(true);
    try {
      const res = await authService.forgotPassword(fpEmail);
      if (res.wait_seconds) {
        setCooldown(res.wait_seconds);
        setNotice(`Please wait ${res.wait_seconds}s.`);
      } else {
        setNotice('Reset code sent — check your email.');
        setCooldown(60);
      }
      setView('forgot-otp');
    } catch (e: any) {
      setError(e?.message || 'Failed to send reset code');
    } finally {
      setFpLoading(false);
    }
  };

  const verifyReset = async () => {
    if (fpOtp.length !== 6 || fpNew.length < 6) {
      setError('Enter the 6-digit code and a password of at least 6 characters.');
      return;
    }
    setError(null);
    setFpLoading(true);
    try {
      await authService.verifyResetOtp(fpEmail, fpOtp, fpNew);
      setView('forgot-done');
    } catch (e: any) {
      setFpOtp('');
      setError(e?.message || 'Invalid or expired code');
    } finally {
      setFpLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.logoMark}>
              <Droplets size={26} color={colors.onInk} strokeWidth={2.2} />
            </View>
            <Text style={styles.brandTitle}>Rototech Dashboard</Text>
            <Text style={styles.brandSub}>Zero Liquid Discharge Solutions</Text>
          </View>

          <View style={styles.card}>
            {view === 'login' && (
              <>
                <View style={styles.tabBar}>
                  {(['password', 'otp'] as Tab[]).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => {
                        setTab(t);
                        setError(null);
                      }}
                      style={[styles.tab, tab === t && styles.tabActive]}
                    >
                      <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                        {t === 'password' ? 'Password' : 'OTP Login'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {tab === 'password' ? (
                  <View style={{ gap: spacing.lg }}>
                    <Field
                      label="Email"
                      icon={<Mail size={18} color={colors.faint} />}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@company.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    <Field
                      label="Password"
                      icon={<Lock size={18} color={colors.faint} />}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Enter password"
                      secureTextEntry={!showPwd}
                      rightIcon={
                        <Pressable onPress={() => setShowPwd((s) => !s)} hitSlop={10}>
                          {showPwd ? (
                            <EyeOff size={18} color={colors.faint} />
                          ) : (
                            <Eye size={18} color={colors.faint} />
                          )}
                        </Pressable>
                      }
                    />
                    {error ? <ErrorBox text={error} /> : null}
                    <PrimaryButton
                      label="Sign In"
                      icon={<LogIn size={18} color={colors.onInk} />}
                      loading={pwdLoading}
                      disabled={!email || !password}
                      onPress={handlePasswordLogin}
                    />
                    <Pressable onPress={() => { setView('forgot'); setError(null); }}>
                      <Text style={styles.linkMuted}>Forgot password?</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: spacing.lg }}>
                    {otpStep === 'email' ? (
                      <>
                        <Field
                          label="Email Address"
                          icon={<Mail size={18} color={colors.faint} />}
                          value={otpEmail}
                          onChangeText={setOtpEmail}
                          placeholder="you@company.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                        />
                        {error ? <ErrorBox text={error} /> : null}
                        {notice ? <NoticeBox text={notice} /> : null}
                        <PrimaryButton
                          label="Send OTP"
                          icon={<Send size={18} color={colors.onInk} />}
                          loading={otpLoading}
                          disabled={!otpEmail}
                          onPress={() => requestOtp()}
                        />
                      </>
                    ) : (
                      <>
                        <Text style={styles.sentTo}>
                          Code sent to <Text style={styles.sentToBold}>{otpEmail}</Text>
                        </Text>
                        <Field
                          label="6-Digit OTP"
                          icon={<KeyRound size={18} color={colors.faint} />}
                          value={otpCode}
                          onChangeText={(v) => setOtpCode(v.replace(/\D/g, '').slice(0, 6))}
                          placeholder="000000"
                          keyboardType="number-pad"
                          centered
                        />
                        {error ? <ErrorBox text={error} /> : null}
                        {notice ? <NoticeBox text={notice} /> : null}
                        <PrimaryButton
                          label="Verify & Login"
                          icon={<LogIn size={18} color={colors.onInk} />}
                          loading={otpLoading}
                          disabled={otpCode.length !== 6}
                          onPress={verifyOtp}
                        />
                        <Pressable
                          disabled={cooldown > 0 || otpLoading}
                          onPress={() => requestOtp(true)}
                          style={styles.resendRow}
                        >
                          <RefreshCw size={13} color={colors.faint} />
                          <Text style={styles.linkMuted}>
                            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => { setOtpStep('email'); setOtpCode(''); }}>
                          <Text style={styles.linkMuted}>Use a different email</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                )}
              </>
            )}

            {view === 'forgot' && (
              <View style={{ gap: spacing.lg }}>
                <BackLink onPress={() => { setView('login'); setError(null); }} />
                <Header
                  icon={<Mail size={22} color={colors.inkSoft} />}
                  title="Reset Password"
                  sub="Enter your email to receive a 6-digit reset code."
                />
                <Field
                  label="Email Address"
                  icon={<Mail size={18} color={colors.faint} />}
                  value={fpEmail}
                  onChangeText={setFpEmail}
                  placeholder="you@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {error ? <ErrorBox text={error} /> : null}
                <PrimaryButton
                  label="Send Reset Code"
                  icon={<Send size={18} color={colors.onInk} />}
                  loading={fpLoading}
                  disabled={!fpEmail}
                  onPress={sendReset}
                />
              </View>
            )}

            {view === 'forgot-otp' && (
              <View style={{ gap: spacing.lg }}>
                <BackLink onPress={() => { setView('forgot'); setError(null); }} />
                <Header
                  icon={<KeyRound size={22} color={colors.inkSoft} />}
                  title="Enter Reset Code"
                  sub={`Sent to ${fpEmail}`}
                />
                <Field
                  label="6-Digit Code"
                  icon={<KeyRound size={18} color={colors.faint} />}
                  value={fpOtp}
                  onChangeText={(v) => setFpOtp(v.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  keyboardType="number-pad"
                  centered
                />
                <Field
                  label="New Password"
                  icon={<Lock size={18} color={colors.faint} />}
                  value={fpNew}
                  onChangeText={setFpNew}
                  placeholder="Min. 6 characters"
                  secureTextEntry
                />
                {error ? <ErrorBox text={error} /> : null}
                {notice ? <NoticeBox text={notice} /> : null}
                <PrimaryButton
                  label="Reset Password"
                  icon={<CheckCircle2 size={18} color={colors.onInk} />}
                  loading={fpLoading}
                  disabled={fpOtp.length !== 6 || fpNew.length < 6}
                  onPress={verifyReset}
                />
              </View>
            )}

            {view === 'forgot-done' && (
              <View style={{ alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.md }}>
                <View style={styles.successIcon}>
                  <CheckCircle2 size={32} color={colors.win} />
                </View>
                <Text style={styles.headerTitle}>Password Reset</Text>
                <Text style={styles.headerSub}>Your password has been updated. You can sign in now.</Text>
                <PrimaryButton
                  label="Back to Login"
                  icon={<LogIn size={18} color={colors.onInk} />}
                  onPress={() => {
                    setView('login');
                    setFpEmail('');
                    setFpOtp('');
                    setFpNew('');
                    setError(null);
                  }}
                  style={{ width: '100%' }}
                />
              </View>
            )}
          </View>

          <Text style={styles.footer}>Developed by TechSentinals LLP</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Small building blocks ────────────────────────────────────────────────────

const Field: React.FC<{
  label: string;
  icon: React.ReactNode;
  rightIcon?: React.ReactNode;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
  centered?: boolean;
}> = ({ label, icon, rightIcon, centered, ...input }) => (
  <View style={{ gap: 7 }}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.inputWrap}>
      <View style={styles.inputIcon}>{icon}</View>
      <TextInput
        placeholderTextColor={colors.faint}
        style={[styles.input, centered && styles.inputCentered]}
        {...input}
      />
      {rightIcon ? <View style={styles.inputRightIcon}>{rightIcon}</View> : null}
    </View>
  </View>
);

const PrimaryButton: React.FC<{
  label: string;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: any;
}> = ({ label, icon, loading, disabled, onPress, style }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled || loading}
    style={({ pressed }) => [
      styles.primaryBtn,
      (disabled || loading) && { opacity: 0.5 },
      pressed && { transform: [{ scale: 0.98 }] },
      style,
    ]}
  >
    {loading ? (
      <ActivityIndicator color={colors.onInk} />
    ) : (
      <>
        {icon}
        <Text style={styles.primaryBtnText}>{label}</Text>
      </>
    )}
  </Pressable>
);

const ErrorBox: React.FC<{ text: string }> = ({ text }) => (
  <View style={styles.errorBox}>
    <Text style={styles.errorText}>{text}</Text>
  </View>
);

const NoticeBox: React.FC<{ text: string }> = ({ text }) => (
  <View style={styles.noticeBox}>
    <Text style={styles.noticeText}>{text}</Text>
  </View>
);

const BackLink: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <Pressable onPress={onPress} style={styles.backLink} hitSlop={8}>
    <ArrowLeft size={15} color={colors.muted} />
    <Text style={styles.backText}>Back</Text>
  </Pressable>
);

const Header: React.FC<{ icon: React.ReactNode; title: string; sub: string }> = ({
  icon,
  title,
  sub,
}) => (
  <View style={{ alignItems: 'center', gap: 8 }}>
    <View style={styles.headerIcon}>{icon}</View>
    <Text style={styles.headerTitle}>{title}</Text>
    <Text style={styles.headerSub}>{sub}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  brand: { alignItems: 'center', gap: 6 },
  logoMark: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...shadow.raised,
  },
  brandTitle: { ...type.h1, color: colors.ink },
  brandSub: { ...type.small, color: colors.muted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadow.card,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center' },
  tabActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  tabText: { ...type.label, color: colors.faint },
  tabTextActive: { color: colors.ink },
  fieldLabel: { ...type.label, color: colors.muted, paddingLeft: 2 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSunken,
  },
  inputIcon: { paddingLeft: 14, paddingRight: 10 },
  inputRightIcon: { paddingRight: 14, paddingLeft: 10 },
  input: { flex: 1, height: '100%', color: colors.ink, fontSize: 14, fontWeight: '600' },
  inputCentered: { textAlign: 'center', letterSpacing: 8, fontSize: 18 },
  primaryBtn: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    ...shadow.raised,
  },
  primaryBtnText: { color: colors.onInk, fontSize: 14, fontWeight: '700' },
  linkMuted: { ...type.small, color: colors.muted, textAlign: 'center', fontWeight: '600' },
  resendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  sentTo: { ...type.small, color: colors.muted, textAlign: 'center' },
  sentToBold: { color: colors.inkSoft, fontWeight: '700' },
  errorBox: {
    backgroundColor: colors.loseSoft,
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorText: { color: colors.lose, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  noticeBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 12,
  },
  noticeText: { color: colors.muted, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { ...type.small, color: colors.muted, fontWeight: '700' },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.winSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { ...type.h2, color: colors.ink },
  headerSub: { ...type.small, color: colors.muted, textAlign: 'center' },
  footer: { ...type.small, color: colors.faint, textAlign: 'center' },
});
