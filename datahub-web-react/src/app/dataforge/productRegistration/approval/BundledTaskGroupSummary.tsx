import React, { useEffect, useState } from 'react';
import { Spin, Typography, TableColumnsType, Divider, Tag } from 'antd';
import './ProductSummaryTab.less';
import { DfSubscriptionBundle, EntityType } from '@src/types.generated';
import { useEntityData } from '@src/app/entity/shared/EntityContext';
import { StyledLink } from '@src/app/shared/styleUtils';
import moment from 'moment';
import useEntityRegistry from '../../../useEntityRegistry';
import { DownloadLink } from '../../dataUsageRights/DownloadLink';
import { StyledTable } from '@src/app/entity/shared/components/styled/StyledTable';
import { SummarySection } from './SummarySection';

const BundledTaskGroupSummary = ({ properties }: { properties?: any }): JSX.Element => {

    const { entityData, loading } = useEntityData();
    const taskGroupUrn = properties?.taskGroupUrn;

    type DataProductTableColumnType = {
            key: React.Key;
            subscriptionUrn: string;
            dataProductName: string;
            dataProductBriefDescription: string;
            dataProductLink: string;
            platformInstance: string;
            accessTimeline: string;
    };
    const entityRegistry = useEntityRegistry();
    const [data, setData] = useState<DataProductTableColumnType[]>([]);
    
    let extensionProducts: any = [];
    let upgradeProducts: any = [];
    let additionProducts: any = [];
    let taskGroupCreationDate = entityData?.taskGroups?.relationships?.find((tg) => tg?.entity?.urn === taskGroupUrn)?.entity?.info?.created?.time;

    // Determine the extension or upgrade based on the page
    const filterSubscriptions = (extUpgrades: any[]) => {
        return extUpgrades?.find((sub) => {
            if (sub?.taskGroup?.info?.rootTaskGroup?.urn === taskGroupUrn && sub?.status !== 'CANCELLED') {
                return true;
            }
            return false;
        });
    }
    (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.map((sub) => {
        // find the subscriptions within the bundle that have an extension or upgrade with appropriate status
        const extension = filterSubscriptions(sub.dfSubscriptionExtensions?.extensions);
        const upgrade = filterSubscriptions(sub.dfSubscriptionUpgrades?.upgrades);
        if(sub?.approvals?.taskGroups?.some((tg) => tg?.info?.rootTaskGroup?.urn === taskGroupUrn &&
                                                    tg.info?.rootTaskGroup?.info?.taskGroupType === 'SUBSCRIPTION_BUNDLE_MODIFICATION'
        )) {                                    
            additionProducts.push(sub);
        }
        if (extension) {
            extension.dfSubscriptionMVP = sub?.dfSubscriptionMVP;
            extension.dataProduct = sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
            extensionProducts.push(extension);
        }
        if (upgrade) {
            upgrade.dfSubscriptionMVP = sub?.dfSubscriptionMVP;
            upgradeProducts.push(upgrade);
        }
    });
    const changesColumns: TableColumnsType<DataProductTableColumnType> = [
        
        {
            title: 'Product Name',
            dataIndex: 'dataProductName',
            render: (text, record: DataProductTableColumnType) => {

                const upgradeProduct = upgradeProducts.find(upgrade => upgrade?.taskGroup?.info?.parentEntity?.urn === record.subscriptionUrn);
                return (
                <>
                    <StyledLink to={record.dataProductLink} target="_blank">
                        <>{upgradeProduct ? upgradeProduct?.dataProduct?.name.concat(' ').concat(upgradeProduct?.dataProduct?.properties?.productVersion) : text}  &nbsp;{' '}</>
                    </StyledLink>
                    {upgradeProduct && (<Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Upgrade</Tag>)}
                    {additionProducts.some(addition => addition?.urn === record.subscriptionUrn) && (<Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Addition</Tag>)}
                </>
                );
            },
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
            render: (text, record: DataProductTableColumnType) => {
                const upgradeAndExtension = upgradeProducts.find(
                    (upgrade) =>
                        upgrade?.taskGroup?.info?.parentEntity?.urn === record.subscriptionUrn &&
                        upgrade?.extensionDescription !== ""
                );
                const extension = extensionProducts.find(
                    (extension) =>
                        extension?.taskGroup?.info?.parentEntity?.urn === record.subscriptionUrn &&
                        extension?.description !== ""
                );

                const addition = additionProducts.find(
                    (addition) => addition?.urn === record.subscriptionUrn)
                    ?.dfSubscriptionMVP || undefined;

                return (
                    <>
                        <Typography.Text>{displayDataAccessTimeline(extension || upgradeAndExtension || addition, text)}&nbsp;{' '}</Typography.Text>
                        {upgradeAndExtension && (
                            <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Extension</Tag>
                        )}
                        {!upgradeAndExtension && extension && (
                            <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Extension</Tag>
                        )}
                    </>
                );
            },        
        },
    ];

    const explanationColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
        },
    ];
    
    const bulletPointDataProducts = (products) => {
        return (
            <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
                {products.map((product) => (
                    <li key={product}>
                        {product.dataProduct?.name} {product.dataProduct?.properties?.productVersion} - {product.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName} - {product.dfSubscriptionMVP?.dataProductModality.platformInstance?.instanceId}
                    </li>
                ))}
            </ul>
        )
    }

    const displayDataAccessTimeline = (upgradeOrExtension, text) => {
       if(!upgradeOrExtension) {
            return text || '';
        }
        const startDate = moment(upgradeOrExtension?.startDate).format('MM/DD/YYYY');
        const endDate = moment(upgradeOrExtension?.endDate).format('MM/DD/YYYY');
        return `${startDate} - ${endDate}`;
    };

    const [upgradeFormQuestion, setUpgradeFormQuestion] = useState<any>([]);
    const [extensionFormQuestions, setExtensionFormQuestions] = useState<any>([]);
    const [attachmentDataSource, setAttachmentDataSource] = useState<any>([]);

        
    useEffect(() => {
        const getUpgradeDescription = (upgradeProducts) => {
            const nonAutoApproved = upgradeProducts
                ?.filter((upgradeProduct) => upgradeProduct?.status !== 'AUTO_APPROVED');
            if(nonAutoApproved?.length < 1) {
                return upgradeProducts[0]?.upgradeDescription || '';
            }
            return nonAutoApproved[0]?.upgradeDescription || '';
        };
        if (upgradeProducts && upgradeProducts.length > 0) {
            setUpgradeFormQuestion([
                {
                    question: 'Upgrading Data Products',
                    value: 
                        <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
                            {upgradeProducts && bulletPointDataProducts(upgradeProducts)}
                        </ul>
                },
                {
                    question: 'New version need',
                    value: getUpgradeDescription(upgradeProducts) || ''
                },
            ]);
        }
        if ((extensionProducts && extensionProducts.length > 0) || (upgradeProducts && upgradeProducts.length > 0)) {
            const upgradeWithExtension = upgradeProducts.filter((upgradeProduct) => upgradeProduct?.extensionDescription);
            if ((extensionProducts && extensionProducts.length > 0) || (upgradeWithExtension && upgradeWithExtension.length > 0)) {
                setExtensionFormQuestions([
                    {
                        question: 'Extending Data Products',
                        value: 
                        (
                            <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
                                {extensionProducts && bulletPointDataProducts(
                                    [...extensionProducts,
                                    ...upgradeWithExtension
                                    ]
                                )}
                            </ul>
                        )
                    },
                    {
                        question: 'Extending access dates',
                        value: displayDataAccessTimeline(extensionProducts[0] || upgradeWithExtension[0] , null),
                    },
                    {
                        question: 'Extending need',
                        value: extensionProducts[0]?.description || upgradeWithExtension[0]?.extensionDescription || '',
                    },
                    {
                        question: 'Accomplishments',
                        value: extensionProducts[0]?.accomplishments ||  upgradeWithExtension[0]?.accomplishments || '',
                    },
                    {
                        question: 'Risks',
                        value: extensionProducts[0]?.risksAssociated  ||  upgradeWithExtension[0]?.risksAssociated || '',
                    },
                ]);
            }

        }
        setAttachmentDataSource([
            {
                question: 'Attachments',
                value: (
                    <>
                        <p
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-start',
                                alignItems: 'start',
                                gap: '15px',
                            }}
                        >
                            {extensionProducts[0]?.attachments?.map((attachment, _index) => (
                                <DownloadLink key={attachment?.id} record={attachment} />
                            ))}
                            {upgradeProducts[0]?.attachments?.map((attachment, _index) => (
                                <DownloadLink key={attachment?.id} record={attachment} />
                            ))}
                            {additionProducts[0]?.attachments?.map((attachment, _index) => (
                                <DownloadLink key={attachment?.id} record={attachment} />
                            ))}
                        </p>
                    </>
                ),
            },
        ]);
    }, [(entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions]);

    useEffect(() => {
            const tableData = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions
            ?.filter((result) => taskGroupCreationDate && moment(result?.dfSubscriptionMVP?.created?.time).isSameOrBefore(moment(taskGroupCreationDate)))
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
                    subscriptionUrn: result?.urn,
                    dataProductName: `${product?.name} ${product?.properties?.productVersion}`,
                    dataProductBriefDescription: product?.properties?.briefDescription?.toString() || '',
                    dataProductLink: entityRegistry.getEntityUrl(EntityType.DataProduct, product?.urn || ''),
                    platformInstance: `${platform} - ${instance}`,
                    accessTimeline: `${moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY')} - ${moment(
                        result?.dfSubscriptionMVP?.endDate,
                    ).format('MM/DD/YYYY')}`,
                };
            }) as DataProductTableColumnType[];
    
            setData(tableData);
    }, [entityData]);


    const attachmentsColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
        },
    ];
    

    const bundleData = entityData as DfSubscriptionBundle;
    const roleList = bundleData?.approvalProperties?.ApproverRole?.split(',') || [];
    roleList.push(...(bundleData?.info?.associatedSubscriptions?.flatMap((sub) => 
        sub?.approvalProperties?.ApproverRole?.split(',') || []) || []));
    
    const isTier1 = roleList?.some((role) => role?.includes('Tier')) || false;

    const getInformationTitle = () => {
        if (upgradeProducts.length > 0) {
            return "UPGRADE";
        } else if (extensionProducts.length > 0) {
            return "EXTENSION";
        } else if (additionProducts.length > 0) {
            return "ADDITION";
        } 
        return "";
    };

    const SubscriptionTaskGroupContent = React.memo((): JSX.Element => {
        return (
            <>
                {(upgradeProducts.length > 0 || extensionProducts.length > 0 || additionProducts.length > 0) ? (
                    <div style={{ padding: '24px' }}>
                        <SummarySection
                            title={`${getInformationTitle()} INFORMATION`}
                            paddingCustom={'0px'} />
                        <Divider style={{ marginTop: '10px', background: 'black'}} />
                        <SummarySection
                            title={"Subscription changes"} 
                            paddingCustom={'10px'}/>
                        <Divider className='form-divider-small'/>
                        <StyledTable columns={changesColumns} pagination={false} size="large" dataSource={data} style={{border: '1px solid #eaeff5', boxShadow: '1px 2px 8px 0px rgba(0, 0, 0, 0.15)'}} />
                        
                        {upgradeProducts.length > 0 ? 
                            (
                                <>
                                    <SummarySection
                                        title={'Upgrade Details'} 
                                        paddingCustom={'50px'} />
                                    <Divider className='form-divider-small'/>
                                    <StyledTable
                                        columns={explanationColumn}
                                        pagination={false}
                                        size="large"
                                        dataSource={upgradeFormQuestion}
                                        style={{ maxWidth: '1000px', border: '1px solid #eaeff5', boxShadow: '1px 2px 8px 0px rgba(0, 0, 0, 0.15)' }} 
                                    />
                                </>
                            ) : (
                                <></>
                            )
                        }
                        {extensionFormQuestions.length > 0 ? 
                            (
                                <>
                                    <SummarySection
                                        title={'Extension Details'}
                                        paddingCustom={'50px'} />
                                    <Divider className='form-divider-small'/>
                                    <StyledTable
                                        columns={explanationColumn}
                                        pagination={false}
                                        size="large"
                                        dataSource={extensionFormQuestions}
                                        style={{ maxWidth: '1000px', border: '1px solid #eaeff5', boxShadow: '1px 2px 8px 0px rgba(0, 0, 0, 0.15)' }} 
                                    />
                                </>
                            ) : (
                                <></>
                            )
                        }
                        <SummarySection
                            title={'Attachments'}
                            paddingCustom={'40px'} 
                        />
                        <Divider className='form-divider-small'/>
                        <StyledTable
                            columns={attachmentsColumn}
                            pagination={false}
                            size="large"
                            dataSource={attachmentDataSource}
                            style={{ maxWidth: '1000px', border: '1px solid #eaeff5', boxShadow: '1px 2px 8px 0px rgba(0, 0, 0, 0.15)' }}
                        />
                    </div>
                ) : (
                    <></>
                )}
            </>
        );
    });
    return (
        <>
            <Spin spinning={loading}>
                <SubscriptionTaskGroupContent />
            </Spin>
        </>
    );
};

export default BundledTaskGroupSummary;

