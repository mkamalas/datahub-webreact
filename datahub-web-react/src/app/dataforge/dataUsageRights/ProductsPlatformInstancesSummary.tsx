import moment from 'moment';
import { TableColumnsType } from 'antd';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { useState, useEffect } from 'react';
import { StyledLink } from '../../shared/styleUtils';
import { DfSubscriptionBundle, EntityType, SubscriptionStatus } from '../../../types.generated';
import useEntityRegistry from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';


type DataProductTableColumnType = {
    key: React.Key;
    dataProductName: any;
    dataProductBriefDescription
    dataProductLink: any;
    platformInstance: any;
    accessTimeline: any;
};

type Props = {
    properties: {
        entityData?: DfSubscriptionBundle;
        loading?: boolean;
    };
};

const ProductPlatformInstancesSummary = (props: Props) => {

    const user = useGetAuthenticatedUser();
    const entityRegistry = useEntityRegistry();
    const entityData = props.properties?.entityData;
    const loading = props.properties?.loading;

    const [data, setData] = useState<DataProductTableColumnType[]>([]);

    const columns: TableColumnsType<DataProductTableColumnType> = [
        {
            title: 'Product Name',
            dataIndex: 'dataProductName',
            render: (text, record: DataProductTableColumnType) => (
                <StyledLink to={record.dataProductLink} target="_blank">
                    {text}
                </StyledLink>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
            width: '20%',
        },
        {
            title: 'Platform Instance',
            dataIndex: 'platformInstance',
            width: '20%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: 'Access Timeline',
            dataIndex: 'accessTimeline',
            width: '20%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
    ];

    useEffect(() => {
        const tableData = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions
            ?.filter((sub) => sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Active)
            ?.map((result, index) => {
                const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;

                const platform =
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                    '';
                const instance =
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
                    '';

                return {
                    key: index,
                    dataProductName: `${product?.name} ${product?.properties?.productVersion}`,
                    dataProductLink: entityRegistry.getEntityUrl(EntityType.DataProduct, product?.urn || ''),
                    platformInstance: `${platform} - ${instance}`,
                    accessTimeline: `${moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY')} - ${moment(
                        result?.dfSubscriptionMVP?.endDate,
                    ).format('MM/DD/YYYY')}`,
                };
            }) as DataProductTableColumnType[];

        setData(tableData);
    }, [entityData]);

    return (
        <div>
            <StyledTable
                loading={loading}
                columns={columns}
                pagination={false}
                size="large"
                dataSource={data}
            />
        </div>
    );


}
export default ProductPlatformInstancesSummary; 