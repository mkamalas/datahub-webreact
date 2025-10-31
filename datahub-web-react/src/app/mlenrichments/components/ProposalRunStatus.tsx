import React from 'react';
import TriangleWarning from "../../../images/TriangleWarning.svg";
import Approved from "../../../images/ApprovedIcon.svg";
import Denied from "../../../images/DeniedIcon.svg";
import VisibilityOn from "../../../images/VisibilityOn.svg";
import Pending from "../../../images/PendingIcon.svg";
import {MlEnrichmentsRunJobStatus} from "../../../types.generated";

enum PredictionStatus {
    PENDING = 'Review Required',
    ACCEPTED = 'Reviewed',
    REJECTED = 'Rejected',
    EDITED = 'Review in Process',
    FAILED = 'Failed',
    PREDICTION_IN_PROCESS = 'Prediction in Progress',
    REVIEW_IN_DRAFT = 'Review in Progress',
    REVIEW_COMPLETED = 'Review Completed',
}
export const PredictionJobStatusMap = {
    [MlEnrichmentsRunJobStatus.Initiated]: PredictionStatus.PREDICTION_IN_PROCESS,
    [MlEnrichmentsRunJobStatus.Processing]: PredictionStatus.PREDICTION_IN_PROCESS,
    [MlEnrichmentsRunJobStatus.PredictionsCompleted]: PredictionStatus.PREDICTION_IN_PROCESS,
    [MlEnrichmentsRunJobStatus.Reviewed]: PredictionStatus.ACCEPTED,
    [MlEnrichmentsRunJobStatus.Failed]: PredictionStatus.FAILED,
    [MlEnrichmentsRunJobStatus.ReviewRequired]: PredictionStatus.PENDING,
    [MlEnrichmentsRunJobStatus.ReviewInProcess]: PredictionStatus.EDITED,
    [MlEnrichmentsRunJobStatus.ReviewInDraft]: PredictionStatus.REVIEW_IN_DRAFT,
    [MlEnrichmentsRunJobStatus.ReviewCompleted]: PredictionStatus.REVIEW_COMPLETED,
};

const IconMap = {
    [PredictionStatus.PENDING]: TriangleWarning,
    [PredictionStatus.ACCEPTED]: Approved,
    [PredictionStatus.REJECTED]: Denied,
    [PredictionStatus.FAILED]: Denied,
    [PredictionStatus.EDITED]: VisibilityOn,
    [PredictionStatus.PREDICTION_IN_PROCESS]: Pending,
    [PredictionStatus.REVIEW_IN_DRAFT]: Pending,
    [PredictionStatus.REVIEW_COMPLETED]: Approved,
};
export const ProposalRunStatus = ({ status }: { status: any }): JSX.Element => {
    status && status === 'PREDICTION_IN_PROCESS'? status = MlEnrichmentsRunJobStatus.Processing : status;
    return (
        <>
            <img src={IconMap[PredictionJobStatusMap[status]]} alt={PredictionJobStatusMap[status]} style={{paddingRight:'5px', display:"inline-flex" }} />
            {PredictionJobStatusMap[status]}
        </>
    )
};