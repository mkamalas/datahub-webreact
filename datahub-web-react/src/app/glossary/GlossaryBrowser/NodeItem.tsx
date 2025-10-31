import { DownOutlined, LoadingOutlined, RightOutlined } from '@ant-design/icons';
import { BookmarksSimple } from '@phosphor-icons/react';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';

import { sortGlossaryNodes } from '@app/entity/glossaryNode/utils';
import { sortGlossaryTerms } from '@app/entity/glossaryTerm/utils';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import { useGlossaryEntityData } from '@app/entityV2/shared/GlossaryEntityContext';
import TermItem, { NameWrapper, TermLink as NodeLink } from '@app/glossary/GlossaryBrowser/TermItem';
import { useEntityRegistry } from '@app/useEntityRegistry';
import useGlossaryChildren from '@src/app/entityV2/glossaryNode/useGlossaryChildren';

import { EntityType, GlossaryNode, GlossaryTerm } from '@types';

const ItemWrapper = styled.div`
    display: flex;
    flex-direction: column;
    font-weight: 700;
    padding-left: 4px;
`;

const NodeWrapper = styled.div`
    align-items: center;
    display: flex;
    margin-bottom: 4px;
`;

const StyledRightOutlined = styled(RightOutlined)`
    cursor: pointer;
    margin-right: 6px;
    font-size: 10px;
`;

const StyledDownOutlined = styled(DownOutlined)`
    cursor: pointer;
    margin-right: 6px;
    font-size: 10px;
`;

const StyledGlossaryNodeIcon = styled(BookmarksSimple)`
    margin-right: 6px;
`;

const ChildrenWrapper = styled.div`
    border-left: solid 1px ${ANTD_GRAY[4]};
    margin-left: 4px;
    padding-left: 12px;
`;

const LoadingWrapper = styled.div`
    padding: 8px;
    display: flex;
    justify-content: center;

    svg {
        height: 15px;
        width: 15px;
    }
`;

interface Props {
    node: GlossaryNode;
    isSelecting?: boolean;
    hideTerms?: boolean;
    openToEntity?: boolean;
    refreshBrowser?: boolean;
    nodeUrnToHide?: string;
    additionalNodeUrnsToHide?: string[]; //Optum Customization
    additionalTermUrnsToHide?: string[]; //Optum Customization
    termUrnToHide?: string;
    overrideChildNodesToShow?: Map<string, string[]>;
    overrideChildTermsToShow?: Map<string, string[]>;
    selectTerm?: (urn: string, displayName: string) => void;
    selectNode?: (urn: string, displayName: string) => void;
}

function NodeItem(props: Props) {
    const {
        node,
        isSelecting,
        hideTerms,
        openToEntity,
        refreshBrowser,
        nodeUrnToHide,
        additionalNodeUrnsToHide, // Optum customization
        additionalTermUrnsToHide, // Optum customization
        termUrnToHide,
        selectTerm,
        selectNode,
        overrideChildNodesToShow,
        overrideChildTermsToShow
    } = props;
    let shouldHideNode = false;
    const foundInHide = nodeUrnToHide === node.urn || (additionalNodeUrnsToHide || []).includes(node.urn);
    shouldHideNode = foundInHide && !overrideChildNodesToShow?.has(node.urn) && !overrideChildTermsToShow?.has(node.urn)

    const [areChildrenVisible, setAreChildrenVisible] = useState(false);
    const entityRegistry = useEntityRegistry();
    const entityUrn = node.urn;
    const {
        scrollRef,
        data: children,
        loading,
    } = useGlossaryChildren({ entityUrn, skip: !areChildrenVisible || shouldHideNode });
    const { entityData } = useGlossaryEntityData();

    useEffect(() => {
        if (openToEntity && entityData && (entityData.parentNodes?.nodes?.some((parent) => parent.urn === node.urn) || entityData.urn === node.urn)) {
            setAreChildrenVisible(true);
        }
    }, [entityData, node.urn, openToEntity]);

    useEffect(() => {
        if (refreshBrowser) {
            setAreChildrenVisible(false);
        }
    }, [refreshBrowser]);

    const isOnEntityPage = entityData && entityData.urn === node.urn;

    function handleSelectNode() {
        if (selectNode) {
            const displayName = entityRegistry.getDisplayName(node.type, node);
            selectNode(node.urn, displayName);
        }
    }

    const childNodes = children
        ?.filter((child) => {
                if (foundInHide) {
                    // include any overridden nodes to show. Ex: 'urn:li:glossaryNode:Classifications'
                    if (overrideChildNodesToShow?.get(node.urn)?.includes(child?.urn)) {
                        return child?.type === EntityType.GlossaryNode;
        }
                    return false;
                }
                return child?.type === EntityType.GlossaryNode;
            })
            .sort((nodeA, nodeB) => sortGlossaryNodes(entityRegistry, nodeA, nodeB));
    const childTerms = children
        ?.filter((child) => {
                // if this node is an overridden node to show, determine any overridden terms to show
                if (node.parentNodes?.nodes?.at(0)?.urn && overrideChildNodesToShow?.get(node.parentNodes?.nodes?.at(0)?.urn)?.includes(node.urn)) {
                    // include any overridden terms to show. Ex: 'urn:li:glossaryTerm:Classifications.Licensed'
                    if (overrideChildTermsToShow?.get(node.urn)?.includes(child?.urn)) {
                        return child?.type === EntityType.GlossaryTerm;
                    }
                    return false; // Hide all other terms
                }
                return child?.type === EntityType.GlossaryTerm;
            })
        .sort((termA, termB) => sortGlossaryTerms(entityRegistry, termA, termB));

    if (shouldHideNode) return null;

    return (
        <ItemWrapper>
            <NodeWrapper>
                {!areChildrenVisible && <StyledRightOutlined onClick={() => setAreChildrenVisible(true)} />}
                {areChildrenVisible && <StyledDownOutlined onClick={() => setAreChildrenVisible(false)} />}
                {!isSelecting && (
                    <NodeLink
                        to={`${entityRegistry.getEntityUrl(node.type, node.urn)}`}
                        $isSelected={entityData?.urn === node.urn}
                    >
                        <StyledGlossaryNodeIcon />
                        {entityRegistry.getDisplayName(node.type, isOnEntityPage ? entityData : node)}
                    </NodeLink>
                )}
                {isSelecting && (
                    <NameWrapper showSelectStyles={!!selectNode} onClick={handleSelectNode}>
                        <StyledGlossaryNodeIcon />
                        {entityRegistry.getDisplayName(node.type, isOnEntityPage ? entityData : node)}
                    </NameWrapper>
                )}
            </NodeWrapper>
            {areChildrenVisible && (
                <>
                    {!children.length && loading && (
                        <LoadingWrapper>
                            <LoadingOutlined />
                        </LoadingWrapper>
                    )}
                    {children.length > 0 && (
                        <ChildrenWrapper>
                            {!hideTerms &&
                                (childTerms as GlossaryTerm[]).map((child) => (
                                    <TermItem 
                                        term={child}
                                        isSelecting={isSelecting} 
                                        selectTerm={selectTerm}
                                        includeActiveTabPath 
                                        additionalTermUrnsToHide={additionalTermUrnsToHide}  // Optum Customization
                                    />
                                ))}
                            {(childNodes as GlossaryNode[]).map((child) => (
                                <NodeItem
                                    key={child.urn}
                                    node={child}
                                    isSelecting={isSelecting}
                                    hideTerms={hideTerms}
                                    openToEntity={openToEntity}
                                    nodeUrnToHide={nodeUrnToHide}
                                    additionalNodeUrnsToHide={additionalNodeUrnsToHide} // Optum Customization
                                    additionalTermUrnsToHide={additionalTermUrnsToHide} // Optum Customization
                                    selectTerm={selectTerm}
                                    selectNode={selectNode}
                                    overrideChildNodesToShow={overrideChildNodesToShow}
                                    overrideChildTermsToShow={overrideChildTermsToShow}
                                />
                            ))}
                        </ChildrenWrapper>
                    )}
                </>
            )}
        </ItemWrapper>
    );
}

export default NodeItem;
