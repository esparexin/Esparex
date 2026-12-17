import { TouchableOpacity, View, Animated } from 'react-native';
import { AppInput, AppButton, AppText, SegmentedOtpInput } from '@esparex/mobile-ui';
import { TEXT_LIMITS } from '@esparex/contracts';
import { AuthLayout } from '../layouts/AuthLayout';
import { useOtpEntry } from '../hooks/useOtpEntry';
import { useOtpVerification } from '../hooks/useOtpVerification';

export const OTPScreen = () => {
    const otpEntryState = useOtpEntry();
    const otpVerificationState = useOtpVerification(otpEntryState);
    const {
        mobile, isNewUser, code, name, setName, loading, resending, error, setError, shakeAnim,
        secondsLeft, formattedTimer, handleDismiss, handleChangeNumber, handleCodeChange,
    } = otpEntryState;
    const { handleResend, handleVerify, isSubmitDisabled } = otpVerificationState;

  return (
    <AuthLayout
      title={isNewUser ? 'Complete Registration' : 'Verify OTP'}
      description={`Enter the 6-digit code sent to +91 ${mobile}`}
      onDismiss={handleDismiss}
      footer={
        <View className="items-center gap-3">
          <TouchableOpacity
            onPress={handleChangeNumber}
            accessibilityRole="button"
            accessibilityLabel="Change mobile number"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppText variant="body" className="text-foreground-secondary">
              Wrong number? <AppText className="text-brand-600 dark:text-brand-400 font-semibold">Change</AppText>
            </AppText>
          </TouchableOpacity>
        </View>
      }
    >
      {isNewUser && (
        <AppInput
          label="Full Name"
          placeholder="Enter your full name"
          value={name}
          onChangeText={(val) => {
            setName(val);
            if (error) setError(null);
          }}
          autoFocus={isNewUser}
          autoCapitalize="words"
          maxLength={TEXT_LIMITS.NAME.MAX}
          accessibilityLabel="Full Name"
          accessibilityHint="Required for new account registration"
        />
      )}

      {/* design-token-ignore: dynamic animation transform */}
      <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
        <SegmentedOtpInput
          length={6}
          value={code}
          onChangeText={handleCodeChange}
          error={error || undefined}
          autoFocus={!isNewUser}
          accessibilityLabel="6-Digit Verification Code"
          accessibilityHint="Enter the 6-digit OTP received via SMS"
        />
      </Animated.View>

      <View className="flex-row items-center justify-between mt-1 px-1">
        {secondsLeft > 0 ? (
          <AppText variant="caption" className="text-foreground-secondary">
            Resend OTP in <AppText variant="caption" className="font-semibold text-foreground-secondary">{formattedTimer}</AppText>
          </AppText>
        ) : (
          <TouchableOpacity
            onPress={handleResend}
            disabled={resending}
            accessibilityRole="button"
            accessibilityLabel="Resend OTP code"
          >
            <AppText variant="caption" className="text-brand-600 dark:text-brand-400 font-semibold">
              {resending ? 'Sending...' : 'Resend OTP'}
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      <AppButton
        label={isNewUser ? 'Verify & Register' : 'Verify & Sign In'}
        onPress={handleVerify}
        loading={loading}
        className="mt-4"
        disabled={isSubmitDisabled}
        accessibilityLabel={isNewUser ? 'Verify and Register Button' : 'Verify and Sign In Button'}
      />
    </AuthLayout>
  );
}
