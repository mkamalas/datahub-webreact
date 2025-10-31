import { QuestionCircleOutlined } from '@ant-design/icons';
import { Table, TableColumnsType, Tooltip } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { DfSubscriptionBundle, EntityType, ProvisioningStatus, SubscriptionStatus } from '../../../../types.generated';
import { AccessDetailsSetupModal, AccessDetailsType, GetAccessDetail } from '../../../dataforge/pages/AccessDetailsSetupModal';
import { stateStyling } from '../../../dataforge/shared';
import { useGetIdentityUrns } from '../../../dataforge/useGetUserIdentity';
import { useGetUserServiceAccounts } from '../../../dataforge/useGetUserServiceAccounts';
import { StyledLink } from '../../../shared/styleUtils';
import useEntityRegistry from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import { StyledTable } from '../../shared/components/styled/StyledTable';

const HelpIcon = styled(QuestionCircleOutlined)`
    padding-left: 5px;
    vertical-align: middle;
    margin-top: -3px;
`;

const UpgradeAvailable = styled.span`
    color: rgba(0, 0, 0, 0.85);
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: italic;
    font-weight: 400;
    margin: 20px;
`;

type DataProductTableColumnType = {
    key: React.Key;
    isUpgradeAvailable?: boolean;
    dataProductName: any;
    dataProductLink: any;
    platformInstance: any;
    accessTimeline: any;
    status: any;
    accessDetails: any;
    expandedAccessDetails: any;
};

type Props = {
    properties: {
        entityData: DfSubscriptionBundle;
        loading: boolean;
    };
};
const AssociatedProductsTab = (props: Props) => {
    const entityData = props.properties?.entityData;
    const loading = props.properties?.loading;

    const entityRegistry = useEntityRegistry();
    const { serviceAccountsData } = useGetUserServiceAccounts();
    const user = useGetAuthenticatedUser();
    const { identity: identity, loading: loadingIdentity } = useGetIdentityUrns();

    const [data, setData] = useState<DataProductTableColumnType[]>([]);

    const [bothView, setBothView] = useState(false);
    const [adminView, setAdminView] = useState(false);
    const [viewerView, setViewerView] = useState(false);

    const columns: TableColumnsType<DataProductTableColumnType> = [
        {
            title: 'Data Product',
            dataIndex: 'dataProductName',
            render: (text, record: DataProductTableColumnType) => (
                <StyledLink to={record.dataProductLink} target="_blank">
                    {!!record?.isUpgradeAvailable && '* '}
                    {text}
                </StyledLink>
            ),
            width: '20%',
        },
        {
            title: 'Platform Instance',
            dataIndex: 'platformInstance',
            width: '20%',
        },
        {
            title: 'Access Timeline',
            dataIndex: 'accessTimeline',
            width: '20%',
        },
        {
            title: 'Status',
            dataIndex: 'status',
            width: '20%',
            render: (_, record: DataProductTableColumnType) => {
                return (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {stateStyling[record.status.toUpperCase()]?.icon}
                        {stateStyling[record.status.toUpperCase()]?.text}
                    </div>
                );
            },
        },
        Table.EXPAND_COLUMN,
        {
            title: (
                <>
                    Access Details
                    <Tooltip
                        title={
                            <>
                                Once Access Details are provisioned, you will be able to see it by clicking the plus (+)
                                button.
                            </>
                        }
                    >
                        <HelpIcon />
                    </Tooltip>
                </>
            ),
            dataIndex: 'accessDetails',
            width: '20%',
        },
    ];

    useEffect(() => {
        const selectedIdentity = identity || [];
        const atleastOneAdmin = selectedIdentity?.some((item) => item.isAdmin === true);
        const atleastOneViewer = selectedIdentity?.some((item) => item.isViewer === true);
        setBothView(atleastOneAdmin && atleastOneViewer);
        setAdminView(atleastOneAdmin);
        setViewerView(atleastOneViewer);
    }, [identity]);

    useEffect(() => {
        const tableData = entityData?.info?.associatedSubscriptions?.map((result, index) => {
            const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;

            const platform =
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                '';
            const platformName = result?.dfSubscriptionMVP?.dataProductModality?.platform?.name || '';
            const instance =
                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                '';

            const enableAccessProvisioning =
                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties
                    ?.enableAccessProvisioning || false;

            const dataAccessGroupIdRL = result?.hcdpIdentity?.dataAccessGroupId || '';

            const matchingIdentity = identity?.find((obj) => obj.urn === `urn:li:hcdpIdentity:${dataAccessGroupIdRL}`);

            const accessDetails =
                GetAccessDetail(
                    result,
                    user?.corpUser?.urn,
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || '',
                    serviceAccountsData
                ) || [];

            const accessDetailsConditions =
                (bothView || viewerView) &&
                matchingIdentity?.isViewer &&
                result?.dfSubscriptionMVP?.status?.toUpperCase() === SubscriptionStatus.Active &&
                (enableAccessProvisioning
                    ? accessDetails?.some((obj) => obj?.status === ProvisioningStatus.Success)
                    : true);

            const accessDetailsText = enableAccessProvisioning ? 'Provisioned' : 'Ready to Request';

            const resourceGroupId =
                result?.hcdpIdentity?.info?.resourceGroupAlias || result?.hcdpIdentity?.dataAccessGroupId || '';
            const resourceGroupIdRL = result?.hcdpIdentity?.info?.resourceGroupId || '';

            return {
                key: index,
                dataProductName: `${product?.name} ${product?.properties?.productVersion}`,
                dataProductLink: entityRegistry.getEntityUrl(EntityType.DataProduct, product?.urn || ''),
                isUpgradeAvailable: product?.properties?.latestVersion != true && result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active,
                status: result?.dfSubscriptionMVP?.status,
                platformInstance: `${platform} - ${instance}`,
                accessTimeline: `${moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY')} - ${moment(
                    result?.dfSubscriptionMVP?.endDate,
                ).format('MM/DD/YYYY')}`,
                accessDetails: accessDetailsConditions ? accessDetailsText : '',
                expandedAccessDetails: accessDetailsConditions ? (
                    <>
                        <AccessDetailsSetupModal
                            visible={true}
                            onClose={() => {}}
                            subscriptionUrn={result?.urn}
                            subscriptionName={result?.name}
                            resourceGroup={resourceGroupId || ''}
                            productUrn={product?.urn || ''}
                            productName={product?.name || ''}
                            platformName={platformName}
                            platformInstanceName={instance}
                            prmId={dataAccessGroupIdRL}
                            accessDetails={accessDetails || ''}
                            accessRole={resourceGroupIdRL || ''}
                            userDetails={user?.corpUser?.urn}
                            accessDetailsType={AccessDetailsType.INLINE}
                        />
                    </>
                ) : (
                    ''
                ),
            };
        }) as DataProductTableColumnType[];
        setData(tableData);
    }, [entityData, identity, user, bothView, viewerView]);

    const showUpgradeText = data.some((result) => result.isUpgradeAvailable);

    return (
        <>
            <StyledTable
                loading={loading || loadingIdentity}
                columns={columns}
                pagination={false}
                size="large"
                dataSource={data}
                expandable={{
                    expandedRowRender: (record: DataProductTableColumnType) => (
                        <p style={{ margin: 0 }}>{record.expandedAccessDetails}</p>
                    ),
                    rowExpandable: (record: DataProductTableColumnType) => !!record.expandedAccessDetails,
                }}
            />
            {showUpgradeText && (
                <UpgradeAvailable>
                    * Data Products marked with an asterisk can be upgraded to new version.
                </UpgradeAvailable>
            )}
        </>
    );
};

export default AssociatedProductsTab;
