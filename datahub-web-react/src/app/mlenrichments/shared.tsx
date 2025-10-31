import React, {useContext} from "react";
import {NewPrediction, ResetRootField, UpdateChanges, UpdateRootField} from "./NewPredictionForm";

export type PredictionContextType = {
    original?: NewPrediction;
    changes: Partial<NewPrediction>;
    error?: any;
    clearChanges: () => void;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
    updateDataset: UpdateChanges;
};
export const PredictionContext = React.createContext<PredictionContextType>({
    original: undefined,
    changes: {},
    updateDataset: (_newChanges) => {},
    clearChanges: () => {},
    resetRootField: (_field) => {},
    updateRootField: (_field, _val) => {},
});
export const useFieldEditor = <K extends keyof NewPrediction>(
    field: K,
): {
    original: NewPrediction[K];
    current: NewPrediction[K];
    updateField: (newVal: NewPrediction[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(PredictionContext);

    const originalVal = original?.[field] as NewPrediction[K];
    const current = (field in changes ? changes[field] : originalVal) as NewPrediction[K];
    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};