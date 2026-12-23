import { randomUUID } from 'expo-crypto';
import { ListingCreatePayloadSchema, type CreateListingRequest } from '@esparex/contracts';
import { PostAdDraft } from '../domain/PostAdDraft';
import { IListingRepository } from '../../listings/application/IListingRepository';
import { IImageUploadService } from './IImageUploadService';
import { PostAdValidator } from './PostAdValidator';
import { PickedImage } from '../domain/PickedImage';
import { UploadedImage } from '../domain/UploadedImage';
import { CreateListingRequestMapper } from './mappers/CreateListingRequestMapper';

type SubmitErrorKind = 'validation' | 'upload' | 'api';

export interface SubmitError {
  kind: SubmitErrorKind;
  message: string;
}

export type SubmitResult =
  | { success: true; listingId: string }
  | ({ success: false } & SubmitError);

export type SubmitPhase = 'uploading' | 'creating';

interface Submission {
  pending?: Promise<SubmitResult>;
  prepared?: { request: CreateListingRequest; key: string };
}

export class PostAdService {
  // Reducer edits replace the draft. Unchanged retries must replay the exact body and key.
  private readonly submissions = new WeakMap<PostAdDraft, Submission>();

  constructor(
    private readonly imageUploadService: IImageUploadService,
    private readonly listingRepository: IListingRepository,
  ) {}

  public submit(draft: PostAdDraft, onPhaseChange?: (phase: SubmitPhase) => void): Promise<SubmitResult> {
    const attempt: Submission = this.submissions.get(draft) ?? {};
    if (attempt.pending) return attempt.pending;
    this.submissions.set(draft, attempt);
    attempt.pending = this.run(draft, attempt, onPhaseChange).catch((): SubmitResult => ({
      success: false, kind: 'api', message: 'Unable to submit the listing. Please try again.',
    })).then(result => {
      if (!result.success) attempt.pending = undefined;
      return result;
    });
    return attempt.pending;
  }

  private async run(
    draft: PostAdDraft,
    attempt: Submission,
    onPhaseChange?: (phase: SubmitPhase) => void,
  ): Promise<SubmitResult> {
    if (!PostAdValidator.isReadyToSubmit(draft)) {
      return { success: false, kind: 'validation', message: 'Please complete all required fields before submitting.' };
    }

    if (!attempt.prepared) {
      onPhaseChange?.('uploading');
      const images: readonly PickedImage[] = draft.pickedImages?.length
        ? draft.pickedImages : (draft.localImages ?? []).map(uri => ({ uri }));
      let uploaded: readonly UploadedImage[];
      try {
        uploaded = await this.imageUploadService.uploadImages(images);
      } catch {
        return { success: false, kind: 'upload', message: 'Photo upload failed. Please try again.' };
      }
      const request = CreateListingRequestMapper.fromDraft(draft, uploaded);
      const parsed = ListingCreatePayloadSchema.safeParse(request);
      if (!parsed.success) {
        return { success: false, kind: 'validation', message: parsed.error.issues[0].message };
      }
      attempt.prepared = { request, key: randomUUID() };
    }
    onPhaseChange?.('creating');
    try {
      const { request, key } = attempt.prepared;
      const created = await this.listingRepository.create(request, key);
      return { success: true, listingId: created.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create your listing. Please try again.';
      return { success: false, kind: 'api', message };
    }
  }
}
