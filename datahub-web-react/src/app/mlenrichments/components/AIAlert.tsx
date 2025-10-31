import React from 'react';
import { Alert } from 'antd';
import styled from 'styled-components/macro';
import { Link } from 'react-router-dom';
import { useGetSearchResultsWithRelationshipsQuery } from '@src/graphql/search.generated';
import { EntityType } from '@src/types.generated';

const AISpan = styled.span`
    font-family: 'Enterprise Sans VF';
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    letter-spacing: 0%;
`;

const AILink = styled(Link)`
    color: #0066F5;
    font-weight: 600;
`;

const AIAlertWrapper = styled.div`
    margin-bottom: 16px;
`;

type AIAlertProps = {
    entityUrn: string;
    predictedDescription: string;
    fieldPredictedDescriptionMap: any[];
    predictedBusinessName: string;
    fieldPredictedBusinessNameMap: any[];
    predictedGlossaryTerm?: string; // New prop for Glossary Term
    canEditName: boolean;
};

const AIAlert = ({
    entityUrn,
    predictedDescription,
    fieldPredictedDescriptionMap,
    predictedBusinessName,
    fieldPredictedBusinessNameMap,
    predictedGlossaryTerm, 
    canEditName,
}: AIAlertProps) => {
    const urn = `urn:li:mlEnrichmentsRun:${entityUrn}`;
    const descriptionUrn = `urn:li:mlEnrichmentsRun:${entityUrn}:description`;
    const glossaryTermUrn = `urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`;

    const { data, loading } = useGetSearchResultsWithRelationshipsQuery({
        variables: {
            input: {
                type: EntityType.MlenrichmentsRun,
                query: '*',
                start: 0,
                count: 3,
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: [urn, descriptionUrn, glossaryTermUrn],
                            },
                        ],
                    },
                ],
            },
        },
        skip: !urn || !descriptionUrn || !glossaryTermUrn, 
    });
    if (loading || !data) {
        return null;
    }
    const results = data?.search?.searchResults || [];
    const status = (results.find((result) => result.entity.urn === urn)?.entity as any)?.info.mlEnrichmentsRunJobStatus;
    const descStatus = (results.find((result) => result.entity.urn === descriptionUrn)?.entity as any)?.info.mlEnrichmentsRunJobStatus;
    const glossaryTermStatus = (results.find((result) => result.entity.urn === glossaryTermUrn)?.entity as any)?.info.mlEnrichmentsRunJobStatus;

    const renderAlert = (message: React.ReactNode, type: 'success' | 'warning') => (
        <AIAlertWrapper>
            <Alert message={message} type={type} showIcon/>
        </AIAlertWrapper>
    );

    const reviewCompletedMessage = () => {
        if (status === 'REVIEW_COMPLETED' && descStatus === 'REVIEW_COMPLETED' && glossaryTermStatus === "REVIEW_COMPLETED" && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms
                    </AILink>
                    .
                </AISpan>
            );
        }
        if (status === 'REVIEW_COMPLETED' && descStatus === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>{' '}
                    .
                </AISpan>
            );
        }
        if (descStatus === 'REVIEW_COMPLETED' && glossaryTermStatus === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                    descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        glossary terms
                    </AILink>{' '}
                    .
                </AISpan>
            );
        }
        if (status === 'REVIEW_COMPLETED' && glossaryTermStatus === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                    business labels
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms
                    </AILink>{' '}
                    .
                </AISpan>
            );
        }
        if (status === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>
                    .
                </AISpan>
            );
        }

        if (descStatus === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>
                    .
                </AISpan>
            );
        }
        if (glossaryTermStatus === 'REVIEW_COMPLETED' && canEditName) {
            return (
                <AISpan>
                    Review completed for{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        Glossary Terms
                    </AILink>
                    .
                </AISpan>
            );
        }

        return null;
    };
    const aiSuggestionsMessage = () => {
        if (
            canEditName &&
            (predictedDescription !== '' || fieldPredictedDescriptionMap.length > 0) &&
            (predictedBusinessName !== '' || fieldPredictedBusinessNameMap.length > 0) &&
            (predictedGlossaryTerm && predictedGlossaryTerm.length > 0) &&
            descStatus !== 'REVIEW_COMPLETED' &&
            status !== 'REVIEW_COMPLETED' &&
            glossaryTermStatus !== 'REVIEW_COMPLETED'
        ) {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms
                    </AILink>
                    .
                </AISpan>
            );
        }
        if (
            canEditName &&
            (predictedDescription !== '' || fieldPredictedDescriptionMap.length > 0) &&
            (predictedBusinessName !== '' || fieldPredictedBusinessNameMap.length > 0) &&
            descStatus !== 'REVIEW_COMPLETED' &&
            status !== 'REVIEW_COMPLETED'
        ) {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>
                    .
                </AISpan>
            );
        }
        if (
            canEditName &&
            (predictedDescription !== '' || fieldPredictedDescriptionMap.length > 0) &&
            (predictedGlossaryTerm && predictedGlossaryTerm.length > 0) &&
            descStatus !== 'REVIEW_COMPLETED' &&
            glossaryTermStatus !== 'REVIEW_COMPLETED'
        ) {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>{' '}
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms
                    </AILink>
                    .
                </AISpan>
            );
        }

        if (
            canEditName &&
            (predictedBusinessName !== '' || fieldPredictedBusinessNameMap.length > 0) &&
            (predictedGlossaryTerm && predictedGlossaryTerm.length > 0) &&
            status !== 'REVIEW_COMPLETED' &&
            glossaryTermStatus !== 'REVIEW_COMPLETED'
        ) {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>
                    and{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms.
                    </AILink>
                    .
                </AISpan>
            );
        }

        if (canEditName && (predictedDescription !== '' || fieldPredictedDescriptionMap.length > 0) && descStatus !== 'REVIEW_COMPLETED') {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:description`}>
                        descriptions
                    </AILink>
                    .
                </AISpan>
            );
        }

        if (canEditName && (predictedBusinessName !== '' || fieldPredictedBusinessNameMap.length > 0) && status !== 'REVIEW_COMPLETED') {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}`}>
                        business labels
                    </AILink>
                    .
                </AISpan>
            );
        }
        if (canEditName && (predictedGlossaryTerm && predictedGlossaryTerm.length > 0) && glossaryTermStatus !== 'REVIEW_COMPLETED') {
            return (
                <AISpan>
                    Please review AI suggested{' '}
                    <AILink to={`/data-forge/mlenrichments/predictionDetails/urn:li:mlEnrichmentsRun:${entityUrn}:glossary_term`}>
                        glossary terms
                    </AILink>
                    .
                </AISpan>
            );
        }

        return null;
    };

    const reviewCompletedBanner = reviewCompletedMessage();
    const aiSuggestionsBanner = aiSuggestionsMessage();

    return (
        <>
            {reviewCompletedBanner && renderAlert(reviewCompletedBanner, 'success')}
            {aiSuggestionsBanner && renderAlert(aiSuggestionsBanner, 'warning')}
        </>
    );
};

export default AIAlert;