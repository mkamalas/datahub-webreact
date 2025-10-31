import { PicCenterOutlined } from '@ant-design/icons';
import * as React from 'react';

import { Entity, IconStyleType, PreviewType } from '@app/entity/Entity';
import { Preview } from '@app/entity/schemaField/preview/Preview';
import { getDataForEntityType } from '@app/entity/shared/containers/profile/utils';
import { capitalizeFirstLetterOnly } from '@app/shared/textUtil';

import { Dataset, EntityType, SchemaFieldEntity, SearchResult } from '@types';
import { EntityProfile } from '@app/entityV2/shared/containers/profile/EntityProfile';
import { useGetSchemaFieldQuery } from '@graphql/schemaField.generated';
import { FetchedEntity } from '@app/lineage/types';
import { globalEntityRegistryV2 } from '@app/EntityRegistryProvider';
import SidebarEntityHeader from '@app/entityV2/shared/containers/profile/sidebar/SidebarEntityHeader';
import SidebarNotesSection from '@app/entityV2/shared/sidebarSection/SidebarNotesSection';

export class SchemaFieldPropertiesEntity implements Entity<SchemaFieldEntity> {
    type: EntityType = EntityType.SchemaField;

    icon = (fontSize: number, styleType: IconStyleType, color = '#BFBFBF') => (
        <PicCenterOutlined style={{ fontSize, color }} />
    );

    isSearchEnabled = () => true;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    getParentDataset = (parent) => {
        return {
            urn: parent?.urn,
            name: parent?.name,
            type: parent?.type,
            platform: parent?.platfrom,
            properties: parent?.properties,
        } as Dataset;
    };

    // Currently unused.
    getAutoCompleteFieldName = () => 'schemaField';

    // Currently unused.
    getPathName = () => 'schemaField';

    getEntityName = () => 'Column';

    getCollectionName = () => 'Columns';

    getSidebarSections = () => [{ component: SidebarEntityHeader }, { component: SidebarNotesSection }];

    // Optum Customization: SchemaField rendering is fully implemented in V2 UX.
    // Repurposing the same implementation for showing column level lineage
    renderProfile = (urn: string) => (
        <EntityProfile
            urn={urn}
            entityType={EntityType.SchemaField}
            useEntityQuery={useGetSchemaFieldQuery}
            tabs={[

            ]}
            sidebarSections={this.getSidebarSections()}
        />
    );
    getGraphName = () => 'schemaField';

    renderPreview = (previewType: PreviewType, data: SchemaFieldEntity) => {
        const parent = data.parent as Dataset;
        return (
            <Preview
                previewType={previewType}
                datasetUrn={data.parent.urn}
                name={data.fieldPath}
                parentContainers={parent?.parentContainers}
                platformName={
                    parent?.platform?.properties?.displayName || capitalizeFirstLetterOnly(parent?.platform?.name)
                }
                platformLogo={parent?.platform?.properties?.logoUrl || ''}
                platformInstanceId={parent?.dataPlatformInstance?.instanceId}
                parentDataset={this.getParentDataset(parent)}
            />
        );
    };

    renderSearch = (result: SearchResult) => this.renderPreview(PreviewType.SEARCH, result.entity as SchemaFieldEntity);

    displayName = (data: SchemaFieldEntity) => data?.fieldPath || data.urn;

    getGenericEntityProperties = (data: SchemaFieldEntity) =>
        getDataForEntityType({ data, entityType: this.type, getOverrideProperties: (newData) => newData });

    supportedCapabilities = () => new Set([]);

    // Optum Customization: SchemaField rendering is fully implemented in V2 UX.
    // Repurposing the same implementation for showing column level lineage
    getLineageVizConfig = (entity: SchemaFieldEntity): FetchedEntity => {
        const parent =
            entity.parent && globalEntityRegistryV2.getGenericEntityProperties(entity.parent.type, entity.parent);
        return {
            urn: entity.urn,
            type: EntityType.SchemaField,
            name: entity?.fieldPath,
            expandedName: `${parent?.name}.${entity?.fieldPath}`,
            icon: parent?.platform?.properties?.logoUrl ?? undefined,
            parent: parent ?? undefined,
        };
    };
}