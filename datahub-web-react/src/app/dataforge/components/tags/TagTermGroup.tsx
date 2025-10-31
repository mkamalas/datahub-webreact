import { Typography, Button } from 'antd';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { PlusOutlined } from '@ant-design/icons';
import Highlight from 'react-highlighter';

import { useEntityRegistry } from '../../../useEntityRegistry';
import {
    AndFilterInput,
    Domain,
    Entity,
    EntityType,
    GlobalTags,
    GlossaryTerms,
    SubResourceType,
} from '../../../../types.generated';
import { EMPTY_MESSAGES, ANTD_GRAY } from '../../../entity/shared/constants';
import { DomainLink } from './DomainLink';
import EditTagTermsModal from './AddTagsTermsModal';
import StyledTerm from './term/StyledTerm';
import Tag from './tag/Tag';
import { useGetSearchResultsQuery } from '../../../../graphql/search.generated';

type Props = {
    uneditableTags?: GlobalTags | null;
    editableTags?: GlobalTags | null;
    editableGlossaryTerms?: GlossaryTerms | null;
    uneditableGlossaryTerms?: GlossaryTerms | null;
    domain?: Domain | undefined | null;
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
    refetch?: () => Promise<any>;
    readOnly?: boolean;
    addParentCallback?: (result: string[]) => any;
    removeParentCallback?: (urn: string) => any;
    parentNodeNamesToHide?: string[];
    additionalTermUrnsToHide?: string[];
    overrideChildNodesToShow?: Map<string, string[]>;
    overrideChildTermsToShow?: Map<string, string[]>;
    additionalFilters?: AndFilterInput[];
    origin?: string;
    handleCancel?: () => any | undefined;
    handleSubmit?: () => any | undefined;
};

const NoElementButton = styled(Button)`
    :not(:last-child) {
        margin-right: 8px;
    }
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
    entityUrn,
    entityType,
    entitySubresource,
    highlightText,
    refetch,
    readOnly,
    addParentCallback,
    removeParentCallback,
    parentNodeNamesToHide,
    additionalTermUrnsToHide,
    overrideChildNodesToShow,
    overrideChildTermsToShow,
    additionalFilters,
    origin,
    handleCancel,
    handleSubmit,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const [showAddModal, setShowAddModal] = useState(false);
    const [addModalType, setAddModalType] = useState(EntityType.Tag);
    const [additionalNodeUrnsToHide, setAdditionalNodeUrnsToHide] = useState([] as string[]);
    const [newOverrideChildNodesToShow, setNewOverrideChildNodesToShow] = useState(new Map());
    const [newOverrideChildTermsToShow, setNewOverrideChildTermsToShow] = useState(new Map());
    const tagsEmpty = !editableTags?.tags?.length && !uneditableTags?.tags?.length;
    const termsEmpty = !editableGlossaryTerms?.terms?.length && !uneditableGlossaryTerms?.terms?.length;
    let renderedTags = 0;

    // Get the node URNs to hide. For example, we may choose to not display Data Platform terms.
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

    // Get the default values for the terms and tags for editing tag values for data product approvals page
    const defaultTerms: { urn: string; entity?: Entity | null  }[] = []; // Initialize items as an empty array
    editableGlossaryTerms?.terms?.forEach((term) => {
        const urnTerm = term?.term?.urn;
        if (urnTerm) {
            defaultTerms.push({ urn: urnTerm, entity: term?.term });
        }
    });
    uneditableGlossaryTerms?.terms?.forEach((term) => {
        const urnTerm = term?.term?.urn;
        if (urnTerm) {
            defaultTerms.push({ urn: urnTerm, entity: term?.term });
        }
    });

    const defaultTags: { urn: string; entity?: Entity | null  }[] = []; // Initialize items as an empty array
    uneditableTags?.tags?.forEach((tag) => {
        const urnTag = tag?.tag?.urn;
        if (urnTag) {
            defaultTags.push({ urn: urnTag, entity: tag?.tag });
        }
    });
    editableTags?.tags?.forEach((tag) => {
        const urnTag = tag?.tag?.urn;
        if (urnTag) {
            defaultTags.push({ urn: urnTag, entity: tag?.tag });
        }
    });

    return (
        <>
            {domain && (
                <DomainLink domain={domain} name={entityRegistry.getDisplayName(EntityType.Domain, domain) || ''} />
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
                        removeParentCallback={removeParentCallback}
                    />
                );
            })}
            {(origin !== "terms-approvals") && editableGlossaryTerms?.terms?.map((term) => (
                <StyledTerm
                    term={term}
                    entityUrn={entityUrn}
                    entitySubresource={entitySubresource}
                    canRemove={canRemove}
                    readOnly={readOnly}
                    highlightText={highlightText}
                    onOpenModal={onOpenModal}
                    refetch={refetch}
                    removeParentCallback={removeParentCallback}
                />
            ))}
            {/* uneditable tags are provided by ingestion pipelines exclusively */}
            {(origin !== "terms-approvals") && uneditableTags?.tags?.map((tag) => {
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
                        removeParentCallback={removeParentCallback}
                    />
                );
            })}
            {/* editable tags may be provided by ingestion pipelines or the UI */}
            {(origin !== "tags-approvals") && editableTags?.tags?.map((tag) => {
                renderedTags += 1;
                if (maxShow && renderedTags > maxShow) return null;

                return (
                    <Tag
                        tag={tag}
                        entityUrn={entityUrn}
                        entitySubresource={entitySubresource}
                        canRemove={canRemove}
                        readOnly={readOnly}
                        highlightText={highlightText}
                        onOpenModal={onOpenModal}
                        refetch={refetch}
                        removeParentCallback={removeParentCallback}
                    />
                );
            })}
            {showEmptyMessage && canAddTag && tagsEmpty && (
                <EmptyContentMessage type="secondary">
                    {EMPTY_MESSAGES.tags.title}. {EMPTY_MESSAGES.tags.description}
                </EmptyContentMessage>
            )}
            {showEmptyMessage && canAddTerm && termsEmpty && (
                <EmptyContentMessage type="secondary">
                    {EMPTY_MESSAGES.terms.title}. {EMPTY_MESSAGES.terms.description}
                </EmptyContentMessage>
            )}
            {(origin !== "tags-approvals") && canAddTag && !readOnly && (
                <NoElementButton
                    type={showEmptyMessage && tagsEmpty ? 'default' : 'text'}
                    onClick={() => {
                        setAddModalType(EntityType.Tag);
                        setShowAddModal(true);
                    }}
                    {...buttonProps}
                >
                    <PlusOutlined style={{ color: '#0066F5', marginBottom: '4px' }} />
                    <span className="tagTermGroupStyle">Add Tag</span>
                </NoElementButton>
            )}
            {(origin !== "terms-approvals") && canAddTerm && !readOnly && (
                <NoElementButton
                    type={showEmptyMessage && termsEmpty ? 'default' : 'text'}
                    onClick={() => {
                        setAddModalType(EntityType.GlossaryTerm);
                        setShowAddModal(true);
                    }}
                    {...buttonProps}
                >
                    <PlusOutlined style={{ color: '#0066F5', marginBottom: '4px' }} />
                    <span className="tagTermGroupStyle">Add Term</span>
                </NoElementButton>
            )}
            {(origin !== "terms-approvals" && showAddModal) && !!entityUrn && !!entityType && (
                <EditTagTermsModal
                    type={addModalType}
                    visible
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
                    onOkOverride={addParentCallback}
                    additionalNodeUrnsToHide={additionalNodeUrnsToHide}
                    additionalTermUrnsToHide={additionalTermUrnsToHide}
                    additionalFilters={additionalFilters}
                    origin={origin}
                    overrideChildNodesToShow={newOverrideChildNodesToShow}
                    overrideChildTermsToShow={newOverrideChildTermsToShow}
                />
            )}
            {(origin === "terms-approvals" || origin === 'tags-approvals') && !!entityUrn && !!entityType && (
                <EditTagTermsModal
                    type={origin == "terms-approvals" ? EntityType.GlossaryTerm : EntityType.Tag}
                    defaultValues={origin == "terms-approvals" ? defaultTerms : defaultTags}
                    visible
                    onCloseModal={() => {
                        handleCancel?.();
                    }}
                    onSubmit={() => {
                        handleSubmit?.();
                    }}
                    resources={[
                        {
                            resourceUrn: entityUrn,
                            subResource: entitySubresource,
                            subResourceType: entitySubresource ? SubResourceType.DatasetField : null,
                        },
                    ]}
                    onOkOverride={addParentCallback}
                    onRemoveOverride={removeParentCallback}
                    additionalNodeUrnsToHide={additionalNodeUrnsToHide}
                    additionalTermUrnsToHide={additionalTermUrnsToHide}
                    overrideChildNodesToShow={newOverrideChildNodesToShow}
                    overrideChildTermsToShow={newOverrideChildTermsToShow}
                    additionalFilters={additionalFilters}
                    origin={origin}
                />
            )}
        </>
    );
}
