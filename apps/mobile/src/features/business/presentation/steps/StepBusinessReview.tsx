import React from 'react';
import { View } from 'react-native';
import { Container, Card, AppText } from '@esparex/mobile-ui';
import { BusinessFormState } from '../../domain/BusinessFormState';

interface StepBusinessReviewProps {
  formState: BusinessFormState;
}

export function StepBusinessReview({ formState }: StepBusinessReviewProps) {
  return (
    <Container className="p-4">
      <Card className="p-4 rounded-2xl bg-card border border-border">
        <AppText variant="h3" className="font-bold text-foreground mb-1">
          Review & Submit Application
        </AppText>
        <AppText variant="caption" className="text-foreground-secondary mb-4">
          Verify your information before submitting for verification
        </AppText>

        <View className="mb-4 pb-3 border-b border-border">
          <AppText variant="body" className="font-bold text-foreground mb-1.5">
            Business Details
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary mb-1">
            <AppText variant="caption" className="font-semibold text-foreground-secondary">Name: </AppText>
            {formState.name}
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary mb-1">
            <AppText variant="caption" className="font-semibold text-foreground-secondary">Type: </AppText>
            {formState.businessType}
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary mb-1">
            <AppText variant="caption" className="font-semibold text-foreground-secondary">Mobile: </AppText>
            {formState.mobile}
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary mb-1">
            <AppText variant="caption" className="font-semibold text-foreground-secondary">Email: </AppText>
            {formState.email}
          </AppText>
        </View>

        <View className="mb-4 pb-3 border-b border-border">
          <AppText variant="body" className="font-bold text-foreground mb-1.5">
            Shop Address
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary">
            {formState.address}, {formState.city}, {formState.state} - {formState.pincode}
          </AppText>
        </View>

        <View className="mb-2 pb-2">
          <AppText variant="body" className="font-bold text-foreground mb-1.5">
            Attached Verification Documents
          </AppText>
          <AppText variant="caption" className="text-foreground-secondary">
            {formState.documents.length} document(s) uploaded
          </AppText>
        </View>
      </Card>
    </Container>
  );
}

