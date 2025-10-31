import React, { useState } from 'react';
import { Divider, List, Checkbox, Radio } from 'antd';
import styled from 'styled-components';
import { DataProduct, Dataset, Entity, EntityPath, EntityType, Role, SearchResult } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { IconStyleType } from '../../entity/Entity';
import { capitalizeFirstLetter } from '../../shared/textUtil';
import { DatasetRec, OwnershipTypeCheck } from '../shared';
import { useFieldEditor } from '../productRegistration/ProductContext';
import DefaultPreviewCard from './DefaultPreviewCard';

const StyledCheckbox = styled(Checkbox)`
    margin-right: 12px;
`;
const StyledRadio = styled(Radio)`
    margin-right: 12px;
`;

const StyledList = styled(List)`
    height: 100%;
    margin-top: -1px;
    box-shadow: ${(props) => props.theme.styles['box-shadow']};
    flex: 1;
    .ant-list-items > .ant-list-item {
        padding-right: 0px;
        padding-left: 0px;
    }
    > .ant-list-header {
        padding-right: 0px;
        padding-left: 0px;
        font-size: 14px;
        font-weight: 600;
        margin-left: -20px;
        border-bottom: none;
        padding-bottom: 0px;
        padding-top: 15px;
    }
    &::-webkit-scrollbar {
        height: 12px;
        width: 5px;
        background: #f2f2f2;
    }
    &::-webkit-scrollbar-thumb {
        background: #cccccc;
        -webkit-border-radius: 1ex;
        -webkit-box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.75);
    }
` as typeof List;

const ListItem = styled.div<{ isSelectMode: boolean }>`
    padding: 16px;
    display: flex;
    align-items: center;
`;

const ThinDivider = styled(Divider)`
    padding: 0px;
    margin: 0px;
`;

type AdditionalProperties = {
    degree?: number;
    paths?: EntityPath[];
};

type Props = {
    // additional data about the search result that is not part of the entity used to enrich the
    // presentation of the entity. For example, metadata about how the entity is related for the case
    // of impact analysis
    additionalPropertiesList?: Array<AdditionalProperties>;
    entities: Array<Entity>;
    onClick?: (index: number) => void;
    isSelectMode?: boolean;
    selectedEntities?: DatasetRec[];
    setSelectedEntities?: (entities: DatasetRec[]) => any;
    bordered?: boolean;
    singleSelect?: boolean;
    showDeleteButton?: boolean;
    diffMap: Map<string, string>;
    onDelete?: (urn: string, name: string) => void;
    datasetDcapDetails?: any[];
};

export const EntityNameList = ({
    additionalPropertiesList,
    entities,
    onClick,
    isSelectMode,
    selectedEntities = [],
    setSelectedEntities,
    bordered = true,
    singleSelect,
    showDeleteButton,
    diffMap,
    onDelete,
    datasetDcapDetails = [],
}: Props) => {
    const entityRegistry = useEntityRegistry();
    const selectedEntityUrns = selectedEntities?.map((entity) => entity.urn) || [];

    const editors = {
        datasets: useFieldEditor('datasets'),
    };

    if (
        additionalPropertiesList?.length !== undefined &&
        additionalPropertiesList.length > 0 &&
        additionalPropertiesList?.length !== entities.length
    ) {
        console.warn(
            'Warning: additionalPropertiesList length provided to EntityNameList does not match entity array length',
            { additionalPropertiesList, entities },
        );
    }

    /**
     * Invoked when a new entity is selected. Simply updates the state of the list of selected entities.
     */
    const onSelectEntity = (selectedEntity: DatasetRec, selected: boolean) => {
        if (singleSelect) {
            if (selected) {
                setSelectedEntities?.([selectedEntity]);
            }
        } else if (selected) {
            setSelectedEntities?.([...selectedEntities, selectedEntity]);
        } else {
            setSelectedEntities?.(selectedEntities?.filter((entity) => entity.urn !== selectedEntity.urn) || []);
        }
    };

    const handleDelete = (urn: string, name: string) => {
        if (onDelete) {
            return onDelete(urn, name);
        }
    };

    return (
        <StyledList
            bordered={bordered}
            dataSource={entities}
            renderItem={(entity, index) => {
                const additionalProperties = additionalPropertiesList?.[index];
                const genericProps = entityRegistry.getGenericEntityProperties(entity.type, entity);
                const platformLogoUrl = genericProps?.platform?.properties?.logoUrl;
                const platformName =
                    genericProps?.platform?.properties?.displayName ||
                    capitalizeFirstLetter(genericProps?.platform?.name);
                const entityTypeName = entityRegistry.getEntityName(entity.type);
                const displayName = entityRegistry.getDisplayName(entity.type, entity);
                const url = entityRegistry.getEntityUrl(entity.type, entity.urn);
                const fallbackIcon = entityRegistry.getIcon(entity.type, 18, IconStyleType.ACCENT);
                const subType = genericProps?.subTypes?.typeNames?.length && genericProps?.subTypes?.typeNames[0];
                const entityCount = genericProps?.entityCount;
                const deprecation = genericProps?.deprecation;

                const platform = genericProps?.platform?.urn || '';
                const platformInstance = (genericProps?.dataPlatformInstance?.instanceId as any) || '';
                const platformInstanceUrn = genericProps?.dataPlatformInstance?.urn || '';
                const meshCertificationInScope = (genericProps?.dataPlatformInstance?.properties?.meshCertificationInScope as any) || '';
                const prodSearchResult: SearchResult = { entity, matchedFields: [] };

                let technicalName = '';
                let technicalNameViewDataset = '';
                let parentContainers = undefined as any;
                let errorStatement = '';
                let removed = false;
                let exists = true;
                let modalities = undefined as any;
                let description = '';
                let briefDescription = '';
                let version = '';
                if (entity.type === EntityType.Dataset) {
                    const ds = entity as Dataset;
                    technicalNameViewDataset = ds?.properties?.name || ds?.name || '';
                    technicalName = ds?.editableProperties?.name?.length ? ds?.properties?.name || ds?.name : '';
                    errorStatement = OwnershipTypeCheck(ds?.ownership?.owners?.map((d) => d.type));
                    parentContainers = ds?.parentContainers;
                    removed = ds?.status?.removed || false;
                    exists = ds?.exists || true;
                }
                if (entity.type === EntityType.DataProduct) {
                    const dp = entity as DataProduct;
                    modalities = dp.modalities?.modalities;
                    briefDescription = dp?.properties?.briefDescription || '';
                    version = dp?.properties?.productVersion || '';
                }

                if (entity.type === EntityType.Role) {
                    const role = entity as Role;
                    description = role?.properties?.description || '';
                }
                return (
                    <>
                        <ListItem isSelectMode={isSelectMode || false}>
                            {singleSelect
                                ? isSelectMode && (
                                    <StyledRadio
                                        className="radioButton"
                                        checked={selectedEntityUrns.indexOf(entity.urn) >= 0}
                                        onChange={(e) =>
                                            onSelectEntity(
                                                {
                                                    urn: entity.urn,
                                                    displayName,
                                                    technicalName: technicalNameViewDataset,
                                                    briefDescription,
                                                    version,
                                                    type: entity.type,
                                                    ownerError: errorStatement,
                                                    platformInstance,
                                                    platform,
                                                    platformInstanceUrn,
                                                    modalities,
                                                    removed,
                                                    exists,
                                                    description,
                                                    meshCertificationInScope, 
                                                },
                                                e.target.checked,
                                            )
                                        }
                                    />
                                )
                                : isSelectMode && (
                                    <StyledCheckbox
                                        checked={selectedEntityUrns.indexOf(entity.urn) >= 0}
                                        onChange={(e) =>
                                            onSelectEntity(
                                                {
                                                    urn: entity.urn,
                                                    displayName,
                                                    technicalName: technicalNameViewDataset,
                                                    briefDescription,
                                                    version,
                                                    type: entity.type,
                                                    ownerError: errorStatement,
                                                    platformInstance,
                                                    platform,
                                                    platformInstanceUrn,
                                                    modalities,
                                                    removed,
                                                    exists,
                                                    description,
                                                    meshCertificationInScope,
                                                },
                                                e.target.checked,
                                            )
                                        }
                                    />
                                )}

                            {entity.type === EntityType.DataProduct || entity.type === EntityType.Role ? (
                                entityRegistry.renderSearchResult(entity.type, prodSearchResult)
                            ) : (
                                <DefaultPreviewCard
                                    entityType={entity.type} //Optum Customized Code
                                    name={displayName}
                                    urn={entity.urn}
                                    logoUrl={platformLogoUrl || undefined}
                                    logoComponent={fallbackIcon}
                                    url={url}
                                    platform={platformName || undefined}
                                    platformInstanceId={genericProps?.dataPlatformInstance?.instanceId}
                                    type={subType || entityTypeName}
                                    titleSizePx={14}
                                    tags={genericProps?.globalTags || undefined}
                                    glossaryTerms={genericProps?.glossaryTerms || undefined}
                                    editableSchemaMetadata={genericProps?.editableSchemaMetadata || undefined} //Optum Customized Code
                                    domain={genericProps?.domain?.domain}
                                    onClick={() => onClick?.(index)}
                                    entityCount={entityCount}
                                    degree={additionalProperties?.degree}
                                    deprecation={deprecation}
                                    paths={additionalProperties?.paths}
                                    technicalName={technicalName}
                                    parentContainers={parentContainers}
                                    newWindow
                                    owners={genericProps?.ownership?.owners || undefined}
                                    showDeleteButton={showDeleteButton}
                                    onDelete={(urn, name) => handleDelete(urn, name)}
                                    diffMap={diffMap}
                                    datasetDcapDetails={datasetDcapDetails} //Optum Customized Code
                                />
                            )}
                        </ListItem>
                        <ThinDivider />
                    </>
                );
            }}
        />
    );
};
