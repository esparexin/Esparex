import type { CreateBusinessPayload } from '@esparex/contracts';
import type { BusinessFormState } from '../../domain/BusinessFormState';

export function mapBusinessDocuments(documents: BusinessFormState['documents']): CreateBusinessPayload['documents'] {
  const urls = (type: BusinessFormState['documents'][number]['type']) =>
    documents.filter(doc => doc.type === type).map(doc => doc.url);
  const certificates = urls('certificate');
  return {
    idProofType: documents.find(doc => doc.type === 'id_proof')?.idProofType ?? 'aadhaar',
    idProof: urls('id_proof'),
    businessProof: urls('business_proof'),
    ...(certificates.length ? { certificates } : {}),
  };
}
