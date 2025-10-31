import * as React from 'react';
import { DatabaseOutlined } from '@ant-design/icons';
import { ExecutionRequest, EntityType, SearchResult } from '../../../types.generated';
import { Entity, IconStyleType, PreviewType } from '../Entity';
import { GenericEntityProperties } from '../shared/types';

const getDisplayName = (data?: ExecutionRequest): string => {
    return data?.id || '';
};

/**
 * Definition of the custom HCP DataCatalog ExecutionRequest entity.
 */
export class ExecutionRequestEntity implements Entity<ExecutionRequest> {
    type: EntityType = EntityType.ExecutionRequest;

    icon = (fontSize: number, _: IconStyleType) => {
        return (
            <DatabaseOutlined
                style={{
                    fontSize,
                    color: '#BFBFBF',
                }}
            />
        );
    };

    isSearchEnabled = () => false;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    // Currently unused.
    getAutoCompleteFieldName = () => 'id';

    // Currently unused.
    getPathName = () => 'id';

    // Currently unused.
    getEntityName = () => 'Execution Request';

    // Currently unused.
    getCollectionName = () => 'Execution Requests';

    // Currently unused.
    renderProfile = (_: string) => <></>;

    // Currently unused.
    renderPreview = (_: PreviewType, _1: ExecutionRequest) => <></>;

    // Currently unused.
    renderSearch = (_: SearchResult) => <></>;

    displayName = (data: ExecutionRequest) => {
        return getDisplayName(data);
    };

    getGenericEntityProperties = (data: ExecutionRequest) => {
        return {
            data,
            entityType: this.type,
            name: getDisplayName(data),
        } as GenericEntityProperties;
    };

    supportedCapabilities = () => {
        return new Set([]);
    };
}
