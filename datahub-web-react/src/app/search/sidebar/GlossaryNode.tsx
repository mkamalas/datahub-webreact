import React from 'react';
import styled from 'styled-components';
import { Typography } from 'antd';
import { formatNumber } from '../../shared/formatNumber';
import ExpandableNode from './ExpandableNode';
import { useEntityRegistry } from '../../useEntityRegistry';
import { sortGlossaryNodes } from '../../entity/glossaryNode/utils';
import { getFilterIconAndLabel } from '../filters/utils';
import { useGetGlossaryNodeWithChildrenQuery } from '../../../graphql/glossaryNode.generated';
import { GLOSSARY_PARENT_NODE_FILTER_NAME } from '../utils/constants';
import SidebarLoadingError from './SidebarLoadingError';
import useToggle from '../../shared/useToggle';
import { EntityType } from '../../../types.generated';
import {
    BrowseProvider,
    useEntityAggregation,
    useGlossaryNode,
    useOnSelectGlossaryNode,
    useIsGlossaryNodeSelected, checkMLEnrichmentFlow,
} from './BrowseContext';
import useSidebarAnalytics from './useSidebarAnalytics';

const Count = styled(Typography.Text)`
    font-size: 12px;
    color: ${(props) => props.color};
    padding-right: 8px;
`;

const GlossaryNode = () => {
    const isSelected = useIsGlossaryNodeSelected();
    const entityAggregation = useEntityAggregation();
    const glossaryNode = useGlossaryNode();
    const registry = useEntityRegistry();
    const { trackToggleNodeEvent, trackSelectNodeEvent } = useSidebarAnalytics();
    const { isOpen, isClosing, toggle } = useToggle({
        initialValue: isSelected,
        closeDelay: 250,
        onToggle: (isNowOpen: boolean) => trackToggleNodeEvent(isNowOpen, 'glossaryNode'),
    });
    const onSelectGlossaryNode = useOnSelectGlossaryNode();

    const { data, loading, error, refetch } = useGetGlossaryNodeWithChildrenQuery({
        variables: {
            urn: glossaryNode.urn,
        },
        /* 
            For ApplicationId glossary node, there are a lot of terms, so we skip the query
            Both node count and terms count will be 0 and onClickHeader will be called
        */
        skip: glossaryNode.urn === 'urn:li:glossaryNode:ApplicationId',
    });

    const children = data?.glossaryNode?.children?.relationships;

    const childNodes =
        (children as any)
            ?.filter((child) => child.entity?.type === EntityType.GlossaryNode)
            .sort((nodeA, nodeB) => sortGlossaryNodes(registry, nodeA.entity, nodeB.entity))
            .map((child) => child.entity) || [];

    const count = childNodes?.length || 0;
    const childTermsLength =
        (children as any)
            ?.filter((child) => child.entity?.type === EntityType.GlossaryTerm)
            ?.length;
    const onClickTriangle = () => {
        if (count) toggle();
    };

    const onClickHeader = () => {
        const isNowSelected = !isSelected;
        onSelectGlossaryNode(isNowSelected);
        trackSelectNodeEvent(isNowSelected ? 'select' : 'deselect', 'glossaryNode');
    };

    const onClickAction = () => {
        if (count > 0 && childTermsLength === 0) {
            onClickTriangle();
        } else {
            onClickHeader();
        }
    }

    const { label } = getFilterIconAndLabel(
        GLOSSARY_PARENT_NODE_FILTER_NAME,
        glossaryNode.urn,
        registry,
        glossaryNode ?? null,
        16,
    );

    const color = '#000';

    return (
        <ExpandableNode
            isOpen={isOpen && !isClosing && !loading}
            header={
                <ExpandableNode.SelectableHeader
                    isOpen={isOpen}
                    isSelected={isSelected}
                    showBorder
                    onClick={onClickAction}
                >
                    <ExpandableNode.HeaderLeft>
                        <ExpandableNode.TriangleButton
                            isOpen={isOpen && !isClosing}
                            isVisible={!!count}
                            onClick={onClickTriangle}
                        />
                        <ExpandableNode.Title color={color} size={14}>
                            {label}
                        </ExpandableNode.Title>
                    </ExpandableNode.HeaderLeft>
                </ExpandableNode.SelectableHeader>
            }
            body={
                <ExpandableNode.Body>
                    {childNodes?.map((glossaryNode) => (
                        <BrowseProvider
                            key={glossaryNode.urn}
                            entityAggregation={entityAggregation}
                            glossaryNode={glossaryNode}
                            isMLEnrichmentsFlow={checkMLEnrichmentFlow()}
                        >
                            <GlossaryNode />
                        </BrowseProvider>
                    ))}
                    {error && <SidebarLoadingError onClickRetry={refetch} />}
                </ExpandableNode.Body>
            }
        />
    );
};

export default GlossaryNode;
