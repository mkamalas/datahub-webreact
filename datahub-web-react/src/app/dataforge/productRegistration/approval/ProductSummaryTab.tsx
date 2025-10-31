import React, { Suspense, useState } from 'react';
import { Typography, Drawer, Spin, Result } from 'antd';
import { EntityType } from '../../../../types.generated';
import './ProductSummaryTab.less';
import { GetDatasetQuery, useGetDatasetQuery } from '../../../../graphql/dataset.generated';
import EntityContext, { useBaseEntity, useEntityData } from '../../../entity/shared/EntityContext';
import { SchemaContents } from '../../../entity/dfDataProduct/profile/SchemaContents';
import { getDataForEntityType } from '../../../entity/shared/containers/profile/utils';
import DataProductSummary from './ProductSummary';

const DatasetDrawerContents = ({ urn }: { urn: string }) => {
    const { loading, data } = useGetDatasetQuery({ variables: { urn } });
    const entityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.Dataset,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const DatasetDescription = () => {
        const baseEntity = useBaseEntity<GetDatasetQuery>();

        return (
            <>
                <Typography.Title level={5}>About</Typography.Title>
                {baseEntity?.dataset?.editableProperties?.description || baseEntity?.dataset?.properties?.description}
            </>
        );
    };

    return (
        <>
            {loading && <span>loading...</span>}
            {!loading && (
                <>
                    <EntityContext.Provider
                        value={{
                            urn,
                            entityType: EntityType.Dataset,
                            entityData,
                            baseEntity: data,
                            loading,
                            dataNotCombinedWithSiblings: data,
                            updateEntity: () => Promise.resolve({}),
                            routeToTab: () => {},
                            refetch: async () => {},
                            lineage: undefined,
                        }}
                    >
                        <DatasetDescription />
                        <Typography.Title level={5}>Schema</Typography.Title>
                        <SchemaContents urn={urn} disabled />
                    </EntityContext.Provider>
                </>
            )}
        </>
    );
};

export const ProductSummaryTab = () => {
    const { loading, entityData } = useEntityData();
    const [openDataset, setOpenDataset] = useState<any>(null);
    const [instanceMap, setInstanceMap] = useState(new Map() as Map<string, any[]>);

    return (
        <Suspense fallback={<Spin />}>
            {!loading && !entityData && (
                <Result status="warning" title="There was an error retrieving the data product." />
            )}
            {!loading && entityData && (
                <Spin spinning={loading}>
                    <DataProductSummary
                        instanceMap={instanceMap}
                        setInstanceMap={setInstanceMap}
                    />
                    <Drawer
                        title={<span style={{ paddingRight: '30px' }}>{openDataset?.name || ''}</span>}
                        placement="right"
                        closable
                        mask={false}
                        maskClosable={false}
                        onClose={() => setOpenDataset(null)}
                        visible={openDataset !== null}
                        width="598px"
                        height="833px"
                        style={{ paddingTop: '150px' }}
                    >
                        {openDataset && openDataset.urn && <DatasetDrawerContents urn={openDataset?.urn} />}
                    </Drawer>
                </Spin>
            )}
        </Suspense>
    );
};
