import React, { useContext } from 'react';
import { RequestStatus } from '../../../../types.generated';
import { GetDataProductQuery } from '../../../../graphql/dataproduct.generated';
import { GetDfSubscriptionQuery } from '../../../../graphql/dfSubscription.generated';

export interface RequestData {
    requestSubject: string;
    requestDetails: string;
    requestStatus: RequestStatus;
    commentText: string;
}

export type UpdateChanges = (newChanges: Partial<RequestData>) => void;

export type ResetRootField = <K extends keyof RequestData>(changeRequestId: string, field: K) => void;

export type UpdateRootField = <K extends keyof RequestData>(
    changeRequestId: string,
    field: K,
    newVal: RequestData[K],
) => void;

export type RequestInfoContextType = {
    // raw?: Map<string, ChangeRequest>;
    original: Map<string, RequestData>;
    changes: Map<string, Partial<RequestData>>;
    loading: boolean;
    refetch: () => Promise<any>;
    clearChanges: (_changeRequestId) => void;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
};

const RequestInfoContext = React.createContext<RequestInfoContextType>({
    original: new Map<string, RequestData>(),
    changes: new Map<string, Partial<RequestData>>(),
    loading: true,
    refetch: () => Promise.resolve({}),
    clearChanges: (_changeRequestId) => {},
    resetRootField: (_changeRequestId, _field) => {},
    updateRootField: (_changeRequestId, _field, _val) => {},
});


export default RequestInfoContext;

export const useEditedRequestInfo = (changeRequestId: string): RequestData => {
    const { original, changes } = useContext(RequestInfoContext);
    return { ...original.get(changeRequestId), ...changes.get(changeRequestId) } as RequestData;
};

export const useFieldEditor = <K extends keyof RequestData>(
    field: K,
    changeRequestId: string,
): {
    original: RequestData[K];
    current: RequestData[K];
    updateField: (newVal: RequestData[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(RequestInfoContext);

    const originalVal = original.get(changeRequestId)?.[field] as RequestData[K];
    const current = (
        field in (changes.get(changeRequestId) || new Map<string, RequestData>())
            ? changes.get(changeRequestId)?.[field]
            : originalVal
    ) as RequestData[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(changeRequestId, field, newVal),
        resetField: () => resetRootField(changeRequestId, field),
    };
};

export const validateChangeRequest = (curRequest: RequestData) => {
    const errors: string[] = [];
    if (!curRequest.requestSubject) {
        errors.push('Request Subject is required');
    }
    if (!curRequest.requestDetails) {
        errors.push('Request Details are required');
    }
    return errors;
};

export const formInputRules = {
    requestDetails: [
        {
            required: true,
            message: 'Request Details are required',
        },
    ],
    requestSubject: [
        {
            required: true,
            message: 'Request Subject is required',
        },
    ],
    commentText: [
        {
            required: true,
            message: 'Comment text is required',
        },
    ],
};
