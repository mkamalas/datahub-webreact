import React from 'react';
import styled from 'styled-components';
import { Typography } from 'antd';
import { formatNumber } from '../../shared/formatNumber';
import ExpandableNode from './ExpandableNode';
import { useEntityRegistry } from '../../useEntityRegistry';
import { getFilterIconAndLabel } from '../filters/utils';
import useAggregationsQuery from './useAggregationsQuery';
import { DOMAINS_FILTER_NAME } from '../utils/constants';
import SidebarLoadingError from './SidebarLoadingError';
import useToggle from '../../shared/useToggle';
import {
    BrowseProvider,
    useEntityAggregation,
    useDomainAggregation,
    useIsDomainSelected,
    useOnSelectDomain,
    checkMLEnrichmentFlow,
} from './BrowseContext';
import useSidebarAnalytics from './useSidebarAnalytics';
import { useHasFilterField } from './SidebarContext';

const Count = styled(Typography.Text)`
    font-size: 12px;
    color: ${(props) => props.color};
    padding-right: 8px;
`;

const DomainNode = () => {
    const isSelected = useIsDomainSelected();
    const entityAggregation = useEntityAggregation();
    const domainAggregation = useDomainAggregation();
    const registry = useEntityRegistry();
    const { count } = domainAggregation;
    const { trackToggleNodeEvent, trackSelectNodeEvent } = useSidebarAnalytics();
    const { isOpen, isClosing, toggle } = useToggle({
        initialValue: isSelected,
        closeDelay: 250,
        onToggle: (isNowOpen: boolean) => trackToggleNodeEvent(isNowOpen, 'domain'),
    });
    const onSelectDomain = useOnSelectDomain();

    const onClickTriangle = () => {
        if (count) toggle();
    };

    const onClickHeader = () => {
        const isNowDomainOnlySelected = !isSelected;
        onSelectDomain(isNowDomainOnlySelected);
        trackSelectNodeEvent(isNowDomainOnlySelected ? 'select' : 'deselect', 'domain');
    };

    const { label } = getFilterIconAndLabel(
        DOMAINS_FILTER_NAME,
        domainAggregation.value,
        registry,
        domainAggregation.entity ?? null,
        16,
    );
    const isMLEnrichmentsFlow = checkMLEnrichmentFlow();
    const { loaded, error, subDomainAggregations, retry } = useAggregationsQuery({
        facets: [DOMAINS_FILTER_NAME],
        maxAggregationCount: 200,
        domainUrn: domainAggregation.value,
        isMLEnrichmentsFlow,
    });

    const color = '#000';

    return (
        <ExpandableNode
            isOpen={isOpen && !isClosing && loaded}
            header={
                <ExpandableNode.SelectableHeader
                    isOpen={isOpen}
                    isSelected={isSelected}
                    showBorder
                    onClick={onClickHeader}
                >
                    <ExpandableNode.HeaderLeft>
                        <ExpandableNode.TriangleButton
                            isOpen={isOpen && !isClosing}
                            isVisible={!!count && !!subDomainAggregations?.length}
                            onClick={onClickTriangle}
                        />
                        <ExpandableNode.Title color={color} size={14}>
                            {label}
                        </ExpandableNode.Title>
                    </ExpandableNode.HeaderLeft>
                    <Count color={color}>{formatNumber(count)}</Count>
                </ExpandableNode.SelectableHeader>
            }
            body={
                <ExpandableNode.Body>
                    {subDomainAggregations?.map((subDomainAggregation) => (
                        <BrowseProvider
                            key={subDomainAggregation.value}
                            entityAggregation={entityAggregation}
                            domainAggregation={subDomainAggregation}
                            isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                        >
                            <DomainNode />
                        </BrowseProvider>
                    ))}
                    {error && <SidebarLoadingError onClickRetry={retry} />}
                </ExpandableNode.Body>
            }
        />
    );
};

export default DomainNode;
