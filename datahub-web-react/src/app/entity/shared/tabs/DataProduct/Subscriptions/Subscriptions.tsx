import { Button, Dropdown, Form, Menu, Modal, Row, Spin, Switch, Tooltip } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import ExcelJS  from 'exceljs';
import { GetDfSubscriptionQuery } from '../../../../../../graphql/dfSubscription.generated';
import { useGetSubscriptionsScrollForDataProductQuery } from '../../../../../../graphql/getSubscriptionsScrollForDataProduct.generated';
import MoreActions from '../../../../../../images/MoreActions.svg';
import RevokeIcon from '../../../../../../images/revoke.svg';
import { ConditionType, DfSubscription, EntityType, FilterOperator } from '../../../../../../types.generated';
import { TerminationModal } from '../../../../../dataforge/pages/TerminationModal';
import { DataProduct } from '../../../../../dataforge/productRegistration/ProductContext';
import { stateStyling, subscriptionState } from '../../../../../dataforge/shared';
import { NewStyledButton, SearchIcon, StyledLink, StyledSearchBar } from '../../../../../shared/styleUtils';
import { useEntityRegistry } from '../../../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';
import '../../../../dfDataProduct/profile/ProductSummary.less';
import { useEntityData } from '../../../EntityContext';
import { StyledTable } from '../../../components/styled/StyledTable';
import { ComposeEmailModal } from './ComposeEmail';
import DownloadIcon from '../../../../../../images/download.svg';
import EmailIcon from '../../../../../../images/email.svg';
import { UserPreview } from '../../../../../dataforge/components/UserPreview';
import { appendXlsxContents, downloadXlsxFile } from '../../../../../search/utils/csvUtils';

type SubscriptionsProps = {
    dataProduct: DataProduct | undefined;
    data: any | undefined;
    subscriptions?: DfSubscription[] | undefined;
};

export const Subscriptions = React.memo(
    ({ dataProduct, data, subscriptions }: SubscriptionsProps) => {
        const [productSubscriptions, setProductSubscriptions] = useState<any>(null);
        const [allProductSubscriptions, setAllProductSubscriptions] = useState<any>(null);
        const [isModalVisible, setTerminationModalVisible] = useState(false);
        const [isProductOwner, setIsProductOwner] = useState(false);
        const [revokeSubscription, setRevokeSubscription] = useState({} as DfSubscription);
        const [filter, setFilterSubscription] = useState<string | undefined>();
        const [curTimeKey, setCurTimeKey] = useState('');
        const user = useGetAuthenticatedUser();
        const history = useHistory();
        const entityRegistry = useEntityRegistry();
        const [selectedSubscriptions, setSelectedSubscriptions] = useState<any>(null);
        const [emailComposeModalVisible, setEmailComposeModalVisible] = useState(false);
        const [extraProps, setExtraProps] = useState<any>({});
        const [emailSubTitle, setEmailSubTitle] = useState('');
        const [enableMassEmail, setEnableMassEmail] = useState(false);
        const [errorModalVisible, setErrorModalVisible] = useState(false);
        const [modalError, setModalError] = useState('');
        const [canSendMassEmail, setCanSendMassEmail] = useState(false);
        const [modalErrorTitle, setModalErrorTitle] = useState('Error');

        const { data: dataProductSubscriptions } = useGetSubscriptionsScrollForDataProductQuery({
            variables: {
                uniqueId: dataProduct?.uniqueId || '',
                input: {
                    types: [EntityType.DfSubscription],
                    query: '',
                    count: 1000,
                    orFilters: [{
                        and: [{
                            field: 'subscriptionStatus',
                            values: ["EDITING"],
                            condition: FilterOperator.Equal,
                            negated: true
                        }],
                    }],
                },
            },
            skip: !dataProduct?.uniqueId || subscriptions !== undefined,
        });

        const formatSubscriptionDate = (date) => {
            return moment(date)?.format('MM/DD/YYYY').toString();
        };

        const { entityData } = useEntityData();
        const canSendEmailPrivilege = entityData?.privileges?.canSendMassEmail || false

        const getSubscriptionStateStyle = (sub) => {
            const state = subscriptionState(sub as GetDfSubscriptionQuery['dfSubscription']);
            const style = stateStyling[state];
            return style;
        };

        const filterSubscription = (value) => {
            if (value && value?.length > 0) {
                setFilterSubscription(value);
                setProductSubscriptions(
                    allProductSubscriptions?.filter((sub) =>
                        JSON.stringify(sub)?.toLowerCase().includes(value.toLowerCase()),
                    ),
                );
            } else {
                setFilterSubscription('');
                setProductSubscriptions(allProductSubscriptions);
            }
        };

        const getSubscriptions = (productOwner) => {

            const calculateRowSpan = (data: any[], uniqueId: string, index: number) => {
                const groupCount = data.filter(item => item?.info?.uniqueId === uniqueId).length;
                const firstIndex = data.findIndex(item => item?.info?.uniqueId === uniqueId);
                return index === firstIndex ? groupCount : 0;
            };

            const subscriptionsForDataProduct =
                subscriptions !== undefined
                    ? subscriptions
                    : dataProductSubscriptions?.getSubscriptionsScrollForDataProduct?.searchResults
                        ?.map((relationship) => relationship.entity as DfSubscription)
                    || [];

            subscriptionsForDataProduct.sort((a, b) => {
                const idA = a?.info?.uniqueId || '';
                const idB = b?.info?.uniqueId || '';
                return idA.localeCompare(idB);
            });

            const prodSubscriptions = subscriptionsForDataProduct
                ?.filter((sub) => {
                    if (!productOwner) {
                        return (
                            sub?.dfSubscriptionMVP?.status === 'ACTIVE' &&
                            sub?.dfSubscriptionProvisioningStatus?.status === 'SUCCESS'
                        );
                    }
                    return sub;
                })
                ?.map((subscription, index) => {
                    const subStyle = getSubscriptionStateStyle(subscription);
                    return {
                        rowSpan: calculateRowSpan(subscriptionsForDataProduct, subscription?.info?.uniqueId || '', index),
                        urn: subscription?.urn,
                        name: subscription?.name,
                        key: subscription?.urn,
                        askId: subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties?.name || '',
                        askID:
                            subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties?.description ||
                            subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties?.name ||
                            subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.name ||
                            subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.urn ||
                            '',
                        askIdDescription: 
                            subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties
                                ?.description ||
                            entityRegistry.getDisplayName(
                                EntityType.GlossaryTerm,
                                subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID,
                            ) ||
                            '',
                        resourceGroup: subscription?.hcdpIdentity?.info?.resourceGroupAlias,
                        developmentLifecycle: subscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle || '',
                        platformInstance:
                            (subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.platform?.properties?.displayName ||
                                subscription?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName || '') +
                            ' - ' +
                                subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId || '',
                        resourceGroupId:
                            subscription?.hcdpIdentity?.info?.resourceGroupAlias || subscription?.hcdpIdentity?.dataAccessGroupId || '',
                        dataAccessGroupName: subscription?.hcdpIdentity?.info?.dataAccessGroupName,
                        status: subStyle?.text,
                        rank: subStyle?.rank,
                        icon: subStyle?.icon,
                        startDate: formatSubscriptionDate(subscription?.dfSubscriptionMVP?.startDate.valueOf()),
                        endDate: formatSubscriptionDate(subscription?.dfSubscriptionMVP?.endDate.valueOf()),
                        accessTime: moment(subscription?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY') +
                            ' - ' +
                            moment(subscription?.dfSubscriptionMVP?.endDate).format('MM/DD/YYYY'),
                        subscriptionData: subscription,
                        uniqueId: subscription?.info?.uniqueId,
                        identityMembers: subscription?.hcdpIdentity?.members?.filter((member) => member?.status === 'APPROVED')
                            .filter((e, i, obj) => obj?.findIndex((a) => a?.user?.urn === e?.user?.urn) === i),
                        productVersion: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion || '',
                    };
                });
            setProductSubscriptions(prodSubscriptions);
            return prodSubscriptions;
        };

        const onRevoke = async (subscription) => {
            setRevokeSubscription(subscription);
            setCurTimeKey(JSON.stringify(new Date().getTime() / 1000));
            setTerminationModalVisible(true);
            setEmailComposeModalVisible(false);
        };

        const onSubmit = () => {
            setTerminationModalVisible(false);
            history.go(0);
        };

        useEffect(() => {
            let productOwner = false;
            if (!data || !data.dataProduct) {
              return;
            }
            data.dataProduct.ownership?.owners?.forEach((owner) => {
              if (owner?.owner?.urn === user?.corpUser.urn) {
                productOwner = true;
              }
            });
            setAllProductSubscriptions(getSubscriptions(productOwner));
            setIsProductOwner(productOwner);
            setCanSendMassEmail(
                canSendEmailPrivilege && (data.dataProduct?.properties?.latestVersion || false)
            );
          }, [data, data?.dataProduct, dataProduct, dataProductSubscriptions, subscriptions, user, canSendEmailPrivilege]);

        const onSubscriptionSelect = (selectedKeys) => {
            setSelectedSubscriptions(selectedKeys);
        };

        const rowSelection = {
            selectedSubscriptions,
            onChange: onSubscriptionSelect,
        };

        const getIdentityMembers = (productSubs) => {
            const members: any[] = [];
            productSubs.forEach((sub) => {
                members.push(allProductSubscriptions?.find(
                    (s) => s.urn === sub)?.identityMembers?.map((member) => member?.user?.urn)
                );
            });
            // Flatten the array and remove duplicate members
            return members.flat().filter((value, index, obj) => obj.indexOf(value) === index);
        };
 
        const validateSelection = (action, title) => {
            if (!selectedSubscriptions || selectedSubscriptions?.length === 0) {
                setModalErrorTitle(title);
                setModalError(`Please select at least one subscription to ${action} subscribers.`);
                setErrorModalVisible(true);
                return false;
            }
            return true;
        };

        const composeEmail = async () => {
            if (!validateSelection('contact', 'Compose Email')) {
                return;
            }
            const members = getIdentityMembers(selectedSubscriptions);
            const props = {
                associatedUrn: data?.dataProduct?.urn,
                subscriptionUrns: selectedSubscriptions,
                requestorRole: isProductOwner ? 'Product Owner' : 'Governance',
                confirmationMessage: `Email request created for ${members?.length} users for ${selectedSubscriptions?.length} subscriptions.`,
            }
            const subTitle = `This email will be sent to ${members?.length} users of ${selectedSubscriptions?.length} subscriptions.`;
            setEmailSubTitle(subTitle);
            setCurTimeKey(JSON.stringify(new Date().getTime() / 1000));
            setTerminationModalVisible(false);
            setExtraProps(props);
            setEmailComposeModalVisible(true);
        };

        const downloadMembers = () => {
            if (!validateSelection('download', 'Download Members')) {
                return;
            }
            const sheetName = 'Subscription Members';
            const workbook = new ExcelJS.Workbook();
            const memberHeader = ['Subscription Name', 'Status', 'Start Date', 'End Date', 'Access group', 'Resource Group', 'Application ID', 'Application Description', 'User Name', 'MSID', 'Email', 'Access Group status', 'Country', 'Department', 'Role'];
            const identities = productSubscriptions.filter((sub) => selectedSubscriptions?.includes(sub?.urn))
                ?.map((sub) => {
                return {
                    subscriptionName: sub?.name || '',
                    subscriptionStatus: sub?.status || '',
                    subscriptionStartDate: sub?.startDate || '',
                    subscriptionEndDate: sub?.endDate || '',
                    accessGroup: sub?.dataAccessGroupName || '',
                    resourceGroup: sub?.resourceGroup || '',
                    applicationId: sub?.askId || '',
                    askIdDescription: sub?.askIdDescription || '',
                    members: sub?.identityMembers?.map((member) => {
                        return {
                            userName: member.user?.properties?.displayName || '',
                            msid: member.user?.properties?.fullName || '',
                            email: member.user?.properties?.email || '',
                            status: member.status || '',
                            country: member.user?.properties?.countryCode || '',
                            department: member.user?.properties?.departmentName || '',
                            role: member?.role || '',
                        };
                    }),
                }
            });

            // get identity members
            const identityMembers = identities.flatMap((identity) => {
                return identity?.members?.map((member) => {
                    return [
                        identity.subscriptionName,
                        identity.subscriptionStatus,
                        identity.subscriptionStartDate,
                        identity.subscriptionEndDate,
                        identity.accessGroup,
                        identity.resourceGroup,
                        identity.applicationId,
                        identity.askIdDescription,
                        member.userName,
                        member.msid,
                        member.email,
                        member.status,
                        member.country,
                        member.department,
                        member.role,
                    ];
                });
            });
            // export to excel
            appendXlsxContents(workbook, memberHeader, identityMembers || [], sheetName);
            downloadXlsxFile(workbook, sheetName);
        };

        const subscriptionColumns = [
            {
                title: 'Subscription Name',
                dataIndex: 'name',
                onCell: (record: any) => ({
                    rowSpan: record.rowSpan,
                }),
                width: 180,
                render: (text, record: any) => (
                    <>
                        <StyledLink
                            to={entityRegistry.getEntityUrl(EntityType.DfSubscription, record?.urn)}
                            target="_blank"
                            style={{
                                    color: '#31629B !important',
                                    overflow: 'hidden',
                                    display: 'inline-block',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    width: '150px'
                                }}
                        >
                            <Tooltip title={record?.name || ''}>{record?.name || ''}</Tooltip>
                        </StyledLink>
                        <div className='id-font'>{record?.uniqueId || '?'}</div>
                    </>
                ),
            },
            {
                title: 'Platform Instance',
                dataIndex: 'platformInstance',
                sorter: (a, b) => a.platformInstance.localeCompare(b.platformInstance),
                key: 'platformInstance',
                width: 200,
            },
            {
                title: 'Product Version',
                dataIndex: 'productVersion',
                align: 'center',
                sorter: (a, b) => a.productVersion.localeCompare(b.productVersion),
            },
            {
                title: 'Status',
                dataIndex: 'status',
                align: 'center',
                sorter: (a, b) => a.status.localeCompare(b.status),
                render: (text, record: any) => (
                    <div>
                        <Tooltip title={text}>
                            <span
                                style={{
                                    overflow: 'hidden',
                                    display: 'inline-block',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    width: '150px',
                                }}
                            >
                                {record?.icon}&nbsp;&nbsp;&nbsp;{text}
                            </span>
                        </Tooltip>
                    </div>
                ),
            },
            {
                title: 'Development Lifecycle',
                dataIndex: 'developmentLifecycle',
                align: 'center',
                onCell: (record: any) => ({
                    rowSpan: record.rowSpan,
                }),
                sorter: (a, b) => a.developmentLifecycle.localeCompare(b.developmentLifecycle),
            },
            {
                title: 'Application ID',
                dataIndex: 'askID',
                onCell: (record: any) => ({
                    rowSpan: record.rowSpan,
                }),
                key: 'askID',
                width: 200
            },
            {
                title: 'Resource Group',
                dataIndex: 'resourceGroupId',
                onCell: (record: any) => ({
                    rowSpan: record.rowSpan,
                }),
                key: 'resourceGroupId',
                width: 200
            },
            {
                title: 'Access Group',
                dataIndex: 'dataAccessGroupName',
                onCell: (record: any) => ({
                    rowSpan: record.rowSpan,
                }),
                render: (text, _record: any) => (
                    <>
                        <div
                            style={{
                                overflow: 'hidden',
                                display: 'inline-block',
                                textOverflow: 'ellipsis',
                                width: '140px',
                            }}
                        >
                            <Tooltip title={text}>{text?.length > 250 ? `${text?.slice(0, 250)}...` : text}</Tooltip>
                        </div>
                    </>
                ),
            },
            {
                title: 'Access time',
                dataIndex: 'accessTime',
                key: 'accessTime',
                width: 200
            },
            ...(isProductOwner
                ? [
                      {
                          title: 'Action',
                          dataIndex: 'X',
                          render: (text, record) => {
                              const isRevokeSubscriptionEnabled =
                                  (user && user?.platformPrivileges?.enableRevokeSubscription) || false;
                              const actionsMenu = (
                                  <Menu mode="vertical">
                                      {record?.status === 'Active' && isRevokeSubscriptionEnabled && (
                                          <Menu.Item
                                              style={{
                                                  fontFamily: 'Arial',
                                                  color: '#31629B',
                                                  fontSize: '16px',
                                                  fontWeight: 'bold',
                                              }}
                                              key="edit"
                                              onClick={() => onRevoke(record)}
                                          >
                                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                                  <img src={RevokeIcon} alt="cancel" style={{ marginRight: '8px' }} />
                                                  Revoke Subscription
                                              </div>
                                          </Menu.Item>
                                      )}
                                  </Menu>
                              );
                              return (
                                  record?.status === 'Active' &&
                                  isRevokeSubscriptionEnabled && (
                                      <Dropdown overlay={actionsMenu}>
                                          <Button type="link" style={{ color: '#31629B' }}>
                                              <img src={MoreActions} alt="more" style={{ paddingLeft: '30px' }} />
                                          </Button>
                                      </Dropdown>
                                  )
                              );
                          },
                      },
                  ]
                : []),
        ];

        const EmailInstructions = () => (
            <>
              <b>Instructions</b>
              <br />
              Use the checkboxes to select the subscription(s), then click on &#39;Compose email&#39; to draft and send the email. 
              The email will be sent to members of the access group with an active view or admin role within the selected subscription. 
              You can preview the list of active access group members by expanding the view located beneath each individual subscription. 
              You can also download a list of members for use in sending communication external to the Data Catalog. 
              Additionally, you have the option to download the same list of members to be used for sending communication outside of the Data Catalog.
            </>
        );

        const ContactSubscribers = () => {
            return (
                <>
                <div className='enable-email' >
                    <Row>
                        <p className='enable-email-text'>Contact Subscribers</p>
                        <Switch
                            checked={enableMassEmail}
                            onChange={(checked) => setEnableMassEmail(checked)}
                        />
                    </Row>
                    {enableMassEmail && <EmailInstructions />}
                </div>
                <Row>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() => composeEmail()}
                        style={{margin: '15px'}}
                        hidden={!enableMassEmail}
                    >
                        <img src={EmailIcon} alt="cancel" style={{ marginRight: '5px' }} />
                        Compose Email
                    </NewStyledButton>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066F5"
                        onClick={() => downloadMembers()}
                        style={{margin: '15px'}}
                        hidden={!enableMassEmail}
                    >
                        <img src={DownloadIcon} alt="cancel" style={{ marginRight: '5px' }} />
                        Download Members
                    </NewStyledButton>
                </Row>
                </>
            )
        };

        // Show members of the expanded subscription row without header and pagination as another table
        const showSubscriptionMembers = {
            expandedRowRender: record => (
              <StyledTable
                columns={[{ dataIndex: 'user', render: (text, sub) => <UserPreview user={sub?.user} /> }]}
                style={{ paddingLeft: '30px' }}
                dataSource={record?.identityMembers}
                showHeader={false}
                pagination={false}
              />
            )
          };
       
        return (
            <>
                <Spin spinning={!productSubscriptions}>
                    <div >
                        <Form layout="inline" style={{float: 'right'}}>
                            <Form.Item style={{paddingTop: '15px'}}>
                                <StyledSearchBar
                                    placeholder="Search in Subscriptions..."
                                    type="search"
                                    value={filter}
                                    allowClear
                                    onChange={(ev) => {
                                        filterSubscription(ev.target.value);
                                    }}
                                    prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                />
                            </Form.Item>
                        </Form>
                        {canSendMassEmail && <ContactSubscribers />}
                    </div>
                    <div>
                        <StyledTable
                            columns={subscriptionColumns}
                            dataSource={productSubscriptions}
                            {...(enableMassEmail ? showSubscriptionMembers : {})}
                            size="large"
                            pagination={{
                                position: ['bottomRight'],
                                size: 'default',
                                showSizeChanger: true,
                            }}
                        rowSelection={enableMassEmail ? rowSelection : undefined}
                        />
                    </div>

                    <TerminationModal
                        modalTitle="Revoke subscription"
                        type="Revoke"
                        modalOkText="Revoke"
                        modalCancelText="Cancel"
                        modalVisible={isModalVisible}
                        hidden={false}
                        subscription={revokeSubscription}
                        key={curTimeKey}
                        onModalSubmit={onSubmit}
                    />
                    <ComposeEmailModal
                        modalTitle="Subscribers contact form"
                        modalSubtitle={emailSubTitle}
                        modalOkText="Send Email"
                        modalCancelText="Cancel"
                        onModalCancel={() => setEmailComposeModalVisible(false)}
                        modalVisible={emailComposeModalVisible}
                        key={curTimeKey}
                        extraProps={extraProps}
                    />
                    <Modal
                        visible={errorModalVisible}
                        keyboard
                        key={curTimeKey}
                        closable
                        onCancel={() => setErrorModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={null}
                    >
                        <h1 className="modal-title">{modalErrorTitle}</h1>
                        <p className="modal-content">{modalError}</p>
                        <div className="button-class">
                            <Button className="modal-sec-btn" onClick={() => setErrorModalVisible(false)} size="large">
                                Close
                            </Button>
                        </div>
                    </Modal>
                </Spin>
            </>
        );
    },
);
