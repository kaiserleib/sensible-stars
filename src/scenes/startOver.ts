import { resetSave } from '../meta';
import { clearJournal } from '../meta/journalStore';

/**
 * START OVER (About), and what Settings' DELETE EVERYTHING does: the save back to a first
 * launch, and the journal, which is stored apart from it, cleared. Resolves once both are
 * stored.
 */
export async function startOver(): Promise<void> {
  await Promise.all([resetSave(), clearJournal()]);
}
