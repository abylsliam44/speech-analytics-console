import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './store';

/**
 * Typed hooks. Features import ONLY this file from app/ (enforced by ESLint),
 * and only types flow back from store.ts, so there is no runtime import cycle.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
