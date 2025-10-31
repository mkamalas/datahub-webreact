import React from 'react'
import { Table, Tooltip } from 'antd';
import { ColumnType } from 'antd/lib/table';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import { GetDatasetQuery } from '../../../../../../graphql/dataset.generated';
import { GetDfSubscriptionQuery } from '../../../../../../graphql/dfSubscription.generated';
import { DfSubscription, EntityType } from '../../../../../../types.generated';
import { UserPreview } from '../../../../../dataforge/components/UserPreview';
import { SubscriptionStatus, isMemberActive, subscriptionState } from '../../../../../dataforge/shared';
import useEntityRegistry from '../../../../../useEntityRegistry';
import { useBaseEntity } from '../../../EntityContext';

const StyledTable = styled(Table)`
    &&& .ant-table-cell-with-append {
        padding: 4px;
    }
    font-family: "Enterprise Sans VF" !important;
    font-weight: 400;
    line-height: 22px;
    font-style: normal;
    font-size: 14px;
` as typeof Table;

export const SubscriptionsTab = (): JSX.Element => {
    const baseEntity = useBaseEntity<GetDatasetQuery>();
    const entityRegistry = useEntityRegistry();
    const rels = baseEntity?.dataset?.incoming?.relationships?.filter((rel) => rel.type === 'Subscribes');
    let subscriptionData = rels?.map((relationship) => relationship.entity as DfSubscription);
    subscriptionData = subscriptionData?.filter((sub) => {
        const subState = subscriptionState(sub as GetDfSubscriptionQuery['dfSubscription']);
        return subState === SubscriptionStatus.Active;
    });

    const columns: ColumnType<any>[] = [
        {
            title: 'Subscription Name',
            dataIndex: 'subscriptionName',
            key: 'subscriptionName',
            width: '25%',
            render: (text: string, record: any) => (
                <>
                    <Tooltip title={text}>
                        <Link
                            to={entityRegistry.getEntityUrl(EntityType.DfSubscription, record?.subscriptionUrn || '')}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            {text}
                        </Link>
                    </Tooltip>
                    <div className="id-font">{record?.subscriptionUID || ''}</div>
                </>
            ),
        },
        {
            title: 'Product Name',
            dataIndex: 'productName',
            key: 'productName',
            width: '25%',
            render: (text: string, record: any) => (
                <>
                    <Tooltip title={text}>
                        <Link
                            to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.productUrn || '')}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            {text}
                        </Link>
                    </Tooltip>
                    <div className="id-font">{record?.productUID || ''}</div>
                </>
            ),
        },
        {
            title: 'Access Group',
            dataIndex: 'accessGroup',
            key: 'accessGroup',
            width: '25%',
            render: (text: string) => (
                <>
                    <Tooltip title={text}>{text}</Tooltip>
                </>
            ),
        },
        {
            title: 'Admins',
            dataIndex: 'admins',
            key: 'admins',
            width: '25%',
            render: (members: any[]) => {
                return members?.map(
                    (r) => r?.role === 'ADMIN' && isMemberActive(r) && r?.user && <UserPreview user={r?.user} />,
                );
            },
        },
    ];

    const tableData = subscriptionData?.map((sub) => {
        return {
            key: sub?.urn,
            subscriptionUrn: sub?.urn,
            subscriptionUID: sub?.info?.uniqueId,
            subscriptionName: sub?.name,
            productUrn: sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn,
            productUID: sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.uniqueId,
            productName:
                `${sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name 
                } ${ 
                sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion}`,
            accessGroup: sub?.hcdpIdentity?.info?.dataAccessGroupName,
            admins: sub?.hcdpIdentity?.members,
        };
    });

    return (
        <>
            <StyledTable columns={columns} dataSource={tableData} pagination={false} />
        </>
    );
};
