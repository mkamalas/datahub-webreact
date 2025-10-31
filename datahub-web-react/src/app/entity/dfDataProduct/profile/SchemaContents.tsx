import React from 'react';
import { Typography } from 'antd';

import { SchemaView } from '../../../dataforge/components/SchemaView';
// import { SchemaView } from '../components/SchemaView';
import { useGetDatasetQuery } from '../../../../graphql/dataset.generated';
import { getDataForEntityType } from '../../shared/containers/profile/utils';
import { EntityType } from '../../../../types.generated';
import { DatasetSelectBrowse } from '../../../dataforge/productRegistration/DatasetSelectBrowse';

export const SchemaContents = React.memo(({ urn, disabled }: { urn: string; disabled: boolean }) => {
    const { loading, data } = useGetDatasetQuery({
        variables: { urn },
    });
    const entityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.Dataset,
                getOverrideProperties: () => ({}),
            })) ||
        null;
    return (
        <>
            {loading && <span>loading...</span>}
            {!loading && (
                <div className="SchemaView" style={{ width: '100%', height:'100%' }}>
                    {!disabled && <DatasetSelectBrowse datasetValue={[urn]} />}
                    <Typography.Title level={5} style={{ paddingTop: '20px' }}>
                        Schema Information
                    </Typography.Title>
                    <div className="schemaclass" style={{ height: '100%', overflow: 'scroll' }}>
                        <SchemaView entityData={entityData} />
                    </div>
                </div>
            )}
        </>
    );
});
