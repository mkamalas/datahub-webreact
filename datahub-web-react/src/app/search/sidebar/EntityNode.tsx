import { Select, Tooltip, Typography } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';

import { IconStyleType } from '@app/entity/Entity';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import {
    BrowseProvider,
    checkMLEnrichmentFlow,
    useEntityAggregation,
    useEntityType,
    useIsEntitySelected,
} from '@app/search/sidebar/BrowseContext';
// import EnvironmentNode from '@app/search/sidebar/EnvironmentNode';
import ExpandableNode from '@app/search/sidebar/ExpandableNode';
import PlatformNode from '@app/search/sidebar/PlatformNode';
// import { useHasFilterField } from '@app/search/sidebar/SidebarContext';
import SidebarLoadingError from '@app/search/sidebar/SidebarLoadingError';
import SortIcon from '../../../images/sort.svg?react';
import useAggregationsQuery from '@app/search/sidebar/useAggregationsQuery';
import useSidebarAnalytics from '@app/search/sidebar/useSidebarAnalytics';
import { MAX_COUNT_VAL, BROWSE_PATH_V2_FILTER_NAME, DOMAINS_FILTER_NAME, PLATFORM_FILTER_NAME } from '@app/search/utils/constants';
import { useGetRootGlossaryNodesQuery } from '@graphql/glossary.generated';
import { sortGlossaryNodes } from '@app/entity/glossaryNode/utils';
import DomainNode from './DomainNode';
import GlossaryNode from './GlossaryNode';

import { formatNumber } from '@app/shared/formatNumber';
import useToggle from '@app/shared/useToggle';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { EntityType } from '@types';
import { CaretDownFilled } from '@ant-design/icons';
import { StyledIcon } from '@app/entity/shared/containers/profile/sidebar/FormInfo/components';

const Count = styled(Typography.Text)`
    font-size: 12px;
    color: ${(props) => props.color};
    padding-left: 4px;
`;

const SelectWrapper = styled.div`
    display: inline-flex;
    align-items: center;
    width: 200px .ant-select-selection-item {
        color: ${ANTD_GRAY[8]} !important;
        font-weight: 700;
    }

    .ant-select-selection-placeholder {
        color: ${ANTD_GRAY[8]};
        font-weight: 700;
    }
    display: flex;
    justify-content: flex-end;
`;
export const SelectWrapperForDataset = (setSortBy, displayButton): JSX.Element => {
    return (
        <>
            {displayButton && (
                <Tooltip title="Sort folder results" showArrow={false} placement="left">
                    <SelectWrapper>
                        <StyledIcon component={SortIcon} />

                        <Select
                            placeholder="Sort"
                            placement="bottomRight"
                            dropdownStyle={{ minWidth: '110px' }}
                            onChange={(value) => setSortBy(value)}
                            bordered={false}
                            suffixIcon={<CaretDownFilled />}
                        >
                            <Select.Option key="sort" value="sort">
                                Size (Default)
                            </Select.Option>
                            <Select.Option key="AtoZ" value="AtoZ">
                                Name A to Z
                            </Select.Option>
                            <Select.Option key="ZtoA" value="ZtoA">
                                Name Z to A
                            </Select.Option>
                        </Select>
                    </SelectWrapper>
                </Tooltip>
            )}
        </>
    );
};
const entityToFilterMap = new Map<EntityType, string>([
                           [EntityType.DataAsset, DOMAINS_FILTER_NAME],
                           [EntityType.DataProduct, DOMAINS_FILTER_NAME],
                           [EntityType.Dataset, PLATFORM_FILTER_NAME],
                           [EntityType.GlossaryTerm, BROWSE_PATH_V2_FILTER_NAME],
]);

const EntityRender = ({entityType, platformAggregations, entityAggregation, domainAggregations,
                      glossaryNodes, error, retry, sortBy}) => {

    if (entityType == EntityType.Dataset) {
        return (<>
            {
                platformAggregations?.map((platformAggregation) => (
                    <BrowseProvider
                        key={platformAggregation.value}
                        entityAggregation={entityAggregation}
                        platformAggregation={platformAggregation}
                        isMLEnrichmentsFlow={checkMLEnrichmentFlow()}
                    >
                        <PlatformNode sortBy = {sortBy}/>
                    </BrowseProvider>
                ))
            }
            {error && <SidebarLoadingError onClickRetry={retry} />}
            </>);
    } if (entityType == EntityType.DataAsset) {
        return (<>
            {
                domainAggregations?.map((domainAggregation) => (
                    <BrowseProvider
                        key={domainAggregation.value}
                        entityAggregation={entityAggregation}
                        domainAggregation={domainAggregation}
                        isMLEnrichmentsFlow={checkMLEnrichmentFlow()}
                    >
                        <DomainNode />
                    </BrowseProvider>
                ))
            }
            {error && <SidebarLoadingError onClickRetry={retry} />}
            </>);
    } if (entityType == EntityType.DataProduct) {
        return (<>
            {
                domainAggregations?.map((domainAggregation) => (
                    <BrowseProvider
                        key={domainAggregation.value}
                        entityAggregation={entityAggregation}
                        domainAggregation={domainAggregation}
                        isMLEnrichmentsFlow={checkMLEnrichmentFlow()}
                    >
                        <DomainNode />
                    </BrowseProvider>
                ))
            }
            {error && <SidebarLoadingError onClickRetry={retry} />}
            </>);
    } if (entityType == EntityType.GlossaryTerm) {
        return (
            <>
                {glossaryNodes.map((glossaryNode) => (
                        <BrowseProvider
                            key={glossaryNode.name}
                            entityAggregation={entityAggregation}
                            isRootNode
                            glossaryNode={glossaryNode}
                            isMLEnrichmentsFlow={checkMLEnrichmentFlow()}
                        >
                            <GlossaryNode />
                        </BrowseProvider>
                    ))}
                {error && <SidebarLoadingError onClickRetry={retry} />}
            </>
        );
    }
    return <></>;
};


interface EntityNodeProps {
    sortBy: string;
    setSortBy: any;
}

const EntityNode: React.FC<EntityNodeProps> = ({ sortBy, setSortBy }) => {
    const isSelected = useIsEntitySelected();
    const entityType = useEntityType();
    const entityAggregation = useEntityAggregation();
    const { count } = entityAggregation;
    const countText = count === MAX_COUNT_VAL ? '10k+' : formatNumber(count);
    const registry = useEntityRegistry();
    const { trackToggleNodeEvent } = useSidebarAnalytics();
    const [displayButton, setDisplayButton] = useState(false);

    const { isOpen, isClosing, toggle } = useToggle({
        initialValue: isSelected,
        closeDelay: 250,
        onToggle: (isNowOpen: boolean) => trackToggleNodeEvent(isNowOpen, 'entity'),
    });

    const onClickHeader = (e) => {
        e.preventDefault();
        if (count) toggle();
        setDisplayButton(!isOpen);
    };
    const isMLEnrichmentsFlow = checkMLEnrichmentFlow();
    const { loaded, error, platformAggregations, domainAggregations, retry } = useAggregationsQuery({
        skip: !isOpen,
        facets: [entityToFilterMap.get(entityType) || ''],
        isMLEnrichmentsFlow,
    });

    const { data: nodesData } = useGetRootGlossaryNodesQuery();

    const displayedNodes = nodesData?.getRootGlossaryNodes?.nodes || [];

    const sortedNodes = displayedNodes.sort((nodeA, nodeB) => sortGlossaryNodes(registry, nodeA, nodeB));


    const color = count > 0 ? '#000' : ANTD_GRAY[8];

    return (
        <ExpandableNode
            isOpen={isOpen && !isClosing && loaded}
            header={
                <>
                <ExpandableNode.Header
                    isOpen={isOpen}
                    showBorder
                    onClick={onClickHeader}
                    style={{ paddingTop: '16px' }}
                    data-testid={`browse-entity-${registry.getCollectionName(entityType)}`}
                >
                    <ExpandableNode.HeaderLeft>
                        {registry.getIcon(entityType, 16, IconStyleType.HIGHLIGHT, color)}
                        <ExpandableNode.Title color={color} size={16} padLeft>
                        {registry.getCollectionName(entityType)}
                        </ExpandableNode.Title>
                        <Count color={color}>{countText}</Count>
                    </ExpandableNode.HeaderLeft>
                    <ExpandableNode.CircleButton isOpen={isOpen && !isClosing} color={color} />
                </ExpandableNode.Header>
                {registry.getCollectionName(entityType) === 'Datasets' && SelectWrapperForDataset(setSortBy, displayButton)}
                </>
            }
            // Customized for Data Platform
            body={
                <ExpandableNode.Body>
                    <EntityRender
                        entityAggregation={entityAggregation}
                        platformAggregations={platformAggregations}
                        domainAggregations={domainAggregations}
                        entityType={entityType}
                        glossaryNodes={sortedNodes}
                        error={error}
                        retry={retry}
                        sortBy={sortBy}
                    />
                </ExpandableNode.Body>
            }
        />
    );
};

export default EntityNode;
