/** PDF の冊数・回数は一覧から数える（模試を足しても表示が古くならないように） */
import { CHEM_PDF_CATALOG } from './chemistryPdfCatalog.generated';

export const CHEM_PDF_BOOK_COUNT = CHEM_PDF_CATALOG.reduce((n, e) => n + 1 + (e.variants?.length ?? 0), 0);

const mocks = CHEM_PDF_CATALOG.filter((e) => e.kind === 'mock');

export const CHEM_MOCK_PDF_ROUNDS = {
  all: mocks.length,
  basic: mocks.filter((e) => e.examCategory === 'basic').length,
  advanced: mocks.filter((e) => e.examCategory === 'advanced').length,
};
