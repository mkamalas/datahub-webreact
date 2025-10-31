import { PlusOutlined } from '@ant-design/icons';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { Button, Typography } from 'antd';
import Highlight from 'react-highlighter';

import { ANTD_GRAY, EMPTY_MESSAGES } from '@app/entity/shared/constants';
import EditTagTermsModal from '@app/shared/tags/AddTagsTermsModal';
import { DomainLink } from '@app/shared/tags/DomainLink';
import Tag from '@app/shared/tags/tag/Tag';
import StyledTerm from '@app/shared/tags/term/StyledTerm';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { Domain, EntityType, GlobalTags, GlossaryTerms, SubResourceType } from '@types';
import { useGetSearchResultsQuery } from '@graphql/search.generated';
import { useEntityData } from '@app/entity/shared/EntityContext'; //Optum Customised Line
import AIStyledTerm from '../../mlenrichments/AIStyledTerm'; //Optum Customised Line

type Props = {
    uneditableTags?: GlobalTags | null;
    editableTags?: GlobalTags | null;
    editableGlossaryTerms?: GlossaryTerms | null;
    uneditableGlossaryTerms?: GlossaryTerms | null;
    domain?: Domain | undefined | null;
    domains?: Domain[] | undefined | null;
    canRemove?: boolean;
    canAddTag?: boolean;
    canAddTerm?: boolean;
    showEmptyMessage?: boolean;
    buttonProps?: Record<string, unknown>;
    onOpenModal?: () => void;
    maxShow?: number;
    entityUrn?: string;
    entityType?: EntityType;
    entitySubresource?: string;
    highlightText?: string;
    fontSize?: number;
    refetch?: () => Promise<any>;
    readOnly?: boolean;
    parentNodeNamesToHide?: string[]; //Optum customized line
    additionalTermUrnsToHide?: string[]; //Optum customized line
    overrideChildNodesToShow?: Map<string, string[]>;
    overrideChildTermsToShow?: Map<string, string[]>;
};

const NoElementButton = styled(Button)`
    :not(:last-child) {
        margin-right: 8px;
    }
    color: #0066F5;
    font-weight: 600;
`;

const TagText = styled.span`
    color: ${ANTD_GRAY[7]};
    margin: 0 7px 0 0;
`;

const EmptyContentMessage = styled(Typography.Paragraph)`
    color: #595960 !important;
    font-family: "Graphik UHG";
    font-size: 12px;
    font-style: normal;
    font-weight: 400 !important;
    line-height: 20px;
`;

const highlightMatchStyle = { background: '#ffe58f', padding: '0' };

export default function TagTermGroup({
    uneditableTags,
    editableTags,
    canRemove,
    canAddTag,
    canAddTerm,
    showEmptyMessage,
    buttonProps,
    onOpenModal,
    maxShow,
    uneditableGlossaryTerms,
    editableGlossaryTerms,
    domain,
    domains,
    entityUrn,
    entityType,
    entitySubresource,
    highlightText,
    fontSize,
    refetch,
    readOnly,
    parentNodeNamesToHide,
    additionalTermUrnsToHide,
    overrideChildNodesToShow,
    overrideChildTermsToShow,
}: Props) {
    const { entityData } = useEntityData(); //Optum Customised Line
    const anyEntityData = entityData as any; //Optum Customised Line
    const entityRegistry = useEntityRegistry();
    const [showAddModal, setShowAddModal] = useState(false);
    const [addModalType, setAddModalType] = useState(EntityType.Tag);
    const [additionalNodeUrnsToHide, setAdditionalNodeUrnsToHide] = useState([] as string[]); //Optum customized line
    const [newOverrideChildNodesToShow, setNewOverrideChildNodesToShow] = useState(new Map());
    const [newOverrideChildTermsToShow, setNewOverrideChildTermsToShow] = useState(new Map());
    const tagsEmpty = !editableTags?.tags?.length && !uneditableTags?.tags?.length;
    const termsEmpty = !editableGlossaryTerms?.terms?.length && !uneditableGlossaryTerms?.terms?.length;

    const predictedGlossaryTerm = anyEntityData?.autoProposedGlossaryTerm || []; //Optum Customised Line
    let renderedTags = 0;

    //Optum customized code starts
    const {
            loading,
            data: nodeData,
            error,
        } = useGetSearchResultsQuery({
            variables: {
                input: {
                    type: EntityType.GlossaryNode,
                    query: '',
                    orFilters: [
                        {
                            and: [
                                {
                                    field: "displayName",
                                    values: parentNodeNamesToHide,
                                }
                            ]
                        }
                    ],
                },
            },
            skip: !parentNodeNamesToHide || parentNodeNamesToHide?.length === 0,
        });

    // Optum Customised code starts
    const getAIGlossaryTermSuggestion = () => {
        let aiGlossaryTerms: { glossaryTerm: any; metadataProposalId: string }[] = [];
        let isAISuggestedGlossaryTerm = false;
    
        if (entityType === 'DATASET' && predictedGlossaryTerm?.length) {
            aiGlossaryTerms = predictedGlossaryTerm.map((term) => ({
                glossaryTerm: term.glossaryTerm,
                metadataProposalId: term.metadataProposalId,
            }));
            isAISuggestedGlossaryTerm = aiGlossaryTerms.length > 0;
        }
    
        return { aiGlossaryTerms, isAISuggestedGlossaryTerm };
    };
    const { aiGlossaryTerms, isAISuggestedGlossaryTerm } = getAIGlossaryTermSuggestion();

    useEffect(() => {
        if (!loading && !error && nodeData?.search && nodeData?.search?.searchResults?.length > 0) {
            setAdditionalNodeUrnsToHide(nodeData?.search?.searchResults?.map((searchResult) => searchResult?.entity?.urn || ''));
            // Update overrideChildNodesToShow keys
            const updatedOverrideChildNodesToShow = new Map(overrideChildNodesToShow);
            nodeData?.search?.searchResults?.forEach((searchResult) => {
                const entityName = searchResult?.entity?.properties?.name;
                const entityUrn = searchResult?.entity?.urn;

                if (entityName && entityUrn && updatedOverrideChildNodesToShow.has(entityName)) {
                    const value = updatedOverrideChildNodesToShow.get(entityName) || [];
                    updatedOverrideChildNodesToShow.delete(entityName);
                    updatedOverrideChildNodesToShow.set(entityUrn, value);
                }
            });

            // Update the state with the modified map
            setNewOverrideChildNodesToShow(updatedOverrideChildNodesToShow);

                // Update overrideChildNodesToShow keys
            const updatedOverrideChildTermsToShow = new Map(overrideChildTermsToShow);
            nodeData?.search?.searchResults?.forEach((searchResult) => {
                const entityName = searchResult?.entity?.properties?.name;
                const entityUrn = searchResult?.entity?.urn;

                if (entityName && entityUrn && updatedOverrideChildTermsToShow.has(entityName)) {
                    const value = updatedOverrideChildTermsToShow.get(entityName) || [];
                    updatedOverrideChildTermsToShow.delete(entityName);
                    updatedOverrideChildTermsToShow.set(entityUrn, value);
                }
            });
            
            // Update the state with the modified map
            setNewOverrideChildTermsToShow(updatedOverrideChildTermsToShow);
        }
    }, [nodeData, nodeData?.search, nodeData?.search?.searchResults]);
    //Optum customized code ends

    return (
        <>
            {domain && (
                <DomainLink domain={domain} name={entityRegistry.getDisplayName(EntityType.Domain, domain) || ''} />
            )}
            {domains?.map((domain) => {
                renderedTags += 1;
                if (maxShow && renderedTags === maxShow + 1)
                    return (
                        <TagText>{domains? `+${domains?.length - maxShow}` : null}</TagText>
                    );
                if (maxShow && renderedTags > maxShow) return null;

                return (
                    <DomainLink domain={domain} name={entityRegistry.getDisplayName(EntityType.Domain, domain) || ''} />
                );
            }
            )}
            {uneditableGlossaryTerms?.terms?.map((term) => {
                renderedTags += 1;
                if (maxShow && renderedTags === maxShow + 1)
                    return (
                        <TagText>
                            <Highlight matchStyle={highlightMatchStyle} search={highlightText}>
                                {uneditableGlossaryTerms?.terms
                                    ? `+${uneditableGlossaryTerms?.terms?.length - maxShow}`
                                    : null}
                            </Highlight>
                        </TagText>
                    );
                if (maxShow && renderedTags > maxShow) return null;

                return (
                    <StyledTerm
                        term={term}
                        entityUrn={entityUrn}
                        entitySubresource={entitySubresource}
                        canRemove={false}
                        readOnly={readOnly}
                        highlightText={highlightText}
                        onOpenModal={onOpenModal}
                        refetch={refetch}
                        fontSize={fontSize}
                    />
                );
            })}
            {!termsEmpty && editableGlossaryTerms?.terms?.map((term) => (
                <StyledTerm
                    term={term}
                    entityUrn={entityUrn}
                    entitySubresource={entitySubresource}
                    canRemove={canRemove && !term?.metadataWriterAudit?.locked}
                    readOnly={readOnly || term?.metadataWriterAudit?.locked || false}
                    highlightText={highlightText}
                    onOpenModal={onOpenModal}
                    refetch={refetch}
                    fontSize={fontSize}
                />
            ))}
            {/* Optum Customised code starts */}
            {
                canAddTerm &&
                aiGlossaryTerms &&
                aiGlossaryTerms
                    .filter(({ glossaryTerm }) => {
                        const existingUrns = [
                            ...(editableGlossaryTerms?.terms || []).map((term) => term.term.urn.trim().toLowerCase()),
                            ...(uneditableGlossaryTerms?.terms || []).map((term) => term.term.urn.trim().toLowerCase()),
                        ];
                        return !existingUrns.includes(glossaryTerm.trim().toLowerCase());
                    })
                    .map(({ glossaryTerm, metadataProposalId }) => (
                        <AIStyledTerm
                            term={glossaryTerm}
                            metadataProposalId={metadataProposalId}
                            entityUrn={entityUrn}
                            entitySubresource={entitySubresource}
                            canRemove={canRemove}
                            readOnly={readOnly}
                            highlightText={highlightText}
                            onOpenModal={onOpenModal}
                            refetch={refetch}
                            fontSize={fontSize}
                            isAISuggestedGlossaryTerm={isAISuggestedGlossaryTerm}
                        />
                    ))
            }
            {/* Optum Customised code ends */}
           
            {/* uneditable tags are provided by ingestion pipelines exclusively */}
            {uneditableTags?.tags?.map((tag) => {
                renderedTags += 1;
                if (maxShow && renderedTags === maxShow + 1)
                    return (
                        <TagText>{uneditableTags?.tags ? `+${uneditableTags?.tags?.length - maxShow}` : null}</TagText>
                    );
                if (maxShow && renderedTags > maxShow) return null;

                return (
                    <Tag
                        tag={tag}
                        entityUrn={entityUrn}
                        entitySubresource={entitySubresource}
                        canRemove={false}
                        readOnly={readOnly}
                        highlightText={highlightText}
                        onOpenModal={onOpenModal}
                        refetch={refetch}
                        fontSize={fontSize}
                    />
                );
            })}
            {/* editable tags may be provided by ingestion pipelines or the UI */}
            {editableTags?.tags?.map((tag) => {
                renderedTags += 1;
                if (maxShow && renderedTags > maxShow) return null;

                return (
                    <Tag
                        tag={tag}
                        entityUrn={entityUrn}
                        entitySubresource={entitySubresource}
                        canRemove={canRemove && !tag?.metadataWriterAudit?.locked}
                        readOnly={readOnly || tag?.metadataWriterAudit?.locked || false}
                        highlightText={highlightText}
                        onOpenModal={onOpenModal}
                        refetch={refetch}
                        fontSize={fontSize}
                    />
                );
            })}
            {showEmptyMessage && canAddTag && tagsEmpty && (
                <EmptyContentMessage type="secondary">
                    {EMPTY_MESSAGES.tags.title}. {EMPTY_MESSAGES.tags.description}
                </EmptyContentMessage>
            )}
            {/* Optum customised line */}
            {showEmptyMessage && canAddTerm && termsEmpty && !isAISuggestedGlossaryTerm && (
                <EmptyContentMessage type="secondary">
                    {EMPTY_MESSAGES.terms.title}. {EMPTY_MESSAGES.terms.description}
                </EmptyContentMessage>
            )}
            {canAddTag && !readOnly && (
                <NoElementButton
                    type={showEmptyMessage && tagsEmpty ? 'default' : 'text'}
                    onClick={() => {
                        setAddModalType(EntityType.Tag);
                        setShowAddModal(true);
                    }}
                    {...buttonProps}
                >
                    <PlusOutlined />
                    <span>Add Tags</span>
                </NoElementButton>
            )}
            {canAddTerm && !readOnly && (
                <NoElementButton
                    type={showEmptyMessage && termsEmpty ? 'default' : 'text'}
                    onClick={() => {
                        setAddModalType(EntityType.GlossaryTerm);
                        setShowAddModal(true);
                    }}
                    {...buttonProps}
                >
                    <PlusOutlined />
                    <span>Add Terms</span>
                </NoElementButton>
            )}
            {showAddModal && !!entityUrn && !!entityType && (
                <EditTagTermsModal
                    type={addModalType}
                    open
                    onCloseModal={() => {
                        onOpenModal?.();
                        setShowAddModal(false);
                        refetch?.();
                    }}
                    resources={[
                        {
                            resourceUrn: entityUrn,
                            subResource: entitySubresource,
                            subResourceType: entitySubresource ? SubResourceType.DatasetField : null,
                        },
                    ]}
                    additionalNodeUrnsToHide={additionalNodeUrnsToHide} //Optum customized line
                    additionalTermUrnsToHide={additionalTermUrnsToHide} //Optum customized line
                    overrideChildNodesToShow={newOverrideChildNodesToShow}
                    overrideChildTermsToShow={newOverrideChildTermsToShow}
                />
            )}
        </>
    );
}