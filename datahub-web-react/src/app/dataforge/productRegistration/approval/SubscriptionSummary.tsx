import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Divider, Spin } from 'antd';
import { useHistory } from 'react-router-dom';
import { useEntityData } from '@src/app/entity/shared/EntityContext';
import { useEntityRegistry } from '../../../useEntityRegistry';
import './ProductSummaryTab.less';
import DataUsageRightsContext, { DataUsageRights } from '../../dataUsageRights/DataUsageRightsContext';
import {
    useUpdateDfSubscriptionBundleMutation,
} from '../../../../graphql/dfSubscription.generated';
import { ProjectInfoForm } from '../../dataUsageRights/ProjectInfoForm';
import { ReviewAndSubmitForm, SubmitModifiedSubscription } from '../../dataUsageRights/ReviewAndSubmitForm';
import { useUpdateDfDataUsageRightsMutation } from '../../../../graphql/dfDataUsageRights.generated';
import { RequestOverviewForm } from '../../dataUsageRights/RequestOverviewForm';
import { queryBundleResultToDataUsageRights, queryResultToDataUsageRights } from '../../dataUsageRights/DataUsageRightsPage';
import { IntendedDataUsageForm } from '../../dataUsageRights/IntendedDataUsageForm';
import { useGetIdentityUrns } from '../../useGetUserIdentity';
import { SummarySection } from './SummarySection';
import { IntendedUseForm } from '../../dataUsageRights/IntendedUse';
import { useEntityContext } from '../../../entity/shared/EntityContext';

const SubscriptionContent = React.memo(
    ({
        urn,
        loading,
        data,
        profilePage,
        isTier1Override,
        showHeader = false
    }: {
        urn: any;
        loading: any;
        data: any;
        profilePage: any;
        isTier1Override?: boolean;
        showHeader?: boolean;
    }) => {
        const entityRegistry = useEntityRegistry();
        const { refetch } = useEntityContext();
        const { clearChanges } = useContext(DataUsageRightsContext);
        const [projectDetailsEditable, setProjectDetailsEditable] = useState(false);
        const [businessOverViewEditable, setBusinessOverViewEditable] = useState(false);
        const [dataUsageEditable, setDataUsageEditable] = useState(false);
        const [intendedDataUsageEditable, setIntendedDataUsageEditable] = useState(false);
        const [dataLinksEditable, setDataLinksEditable] = useState(false);
        const [attachmentsEditable, setAttachmentsEditable] = useState(false);
        const [subscriptionOverviewEditable, setSubscriptionOverviewEditable] = useState(false);
        const [isDisableEdit, setIsDisableEdit] = useState(false);
        const [changes, setChanges] = useState<Partial<DataUsageRights>>({});
        const [showDAG, setShowDAG] = useState(false);
        const [updateDUR] = useUpdateDfDataUsageRightsMutation();
        const [updateSub] = useUpdateDfSubscriptionBundleMutation();
        const history = useHistory();

        const { identity, loading: loadingIdentities, error: errorFetchingIdentities, me } = useGetIdentityUrns();
        const canStatusAllowEdit = () => {
            return (data?.info?.associatedSubscriptions?.some((sub) => {
                if (sub?.dfSubscriptionMVP?.status === 'EDITING' || sub?.dfSubscriptionMVP?.status === 'PENDING_APPROVAL') {
                    return true;
                }
            }) && !data?.info?.associatedSubscriptions?.some((sub) => {
                if (sub?.dfSubscriptionMVP?.status === 'ACTIVE') {
                    return true;
                }
            })) || false;
        };

        const [allowEdit, setAllowEdit] = useState(false);
        let dfSubscription: any;
        if (urn) {
            dfSubscription = useMemo<DataUsageRights | undefined>(() => {
                if (loading || !data) {
                    return undefined;
                }
                if (urn?.startsWith("urn:li:dfSubscriptionBundle")) {
                    const allDataProducts = data?.info?.associatedSubscriptions?.flatMap((sub) => {
                        return sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
                    });
                    return queryBundleResultToDataUsageRights(
                                    data,
                                    allDataProducts);
                }
                else {
                    return queryResultToDataUsageRights(
                        data?.dfSubscriptionGovernsDUR?.dataUsageRights,
                        data,
                        data?.attachments,
                        entityRegistry,
                    );
                }
            }, [loading, data]);
        }
        const getDataAccessGroupId = (value) => {
            if (value === null || value === undefined || value.length === 0) {
                return value;
            }
            return `urn:li:hcdpIdentity:${JSON.parse(value)?.dataAccessGroupId}`;
        };
        const getResourceGroupName = (value) => {
            if (value === null || value === undefined || value.length === 0) {
                return value;
            }
            return JSON.parse(value).name;
        };
        useEffect(() => {
            if (profilePage) {
                setAllowEdit(false);
            }
            if (identity) {
                // @ts-ignore
                if (!profilePage && identity.find((id) => id.name === getResourceGroupName(dfSubscription?.resourceGroup) || id.urn ===  getDataAccessGroupId(dfSubscription?.dataAccessGroup))?.isAdmin) {
                    setAllowEdit(true);
                }
            }
        }, [identity, profilePage]);
        useEffect(() => {
            const containsNotPending = data?.info?.associatedSubscriptions?.some(
                (sub) => sub?.dfSubscriptionMVP?.status !== 'PENDING_APPROVAL',
            );
            if (containsNotPending) {
                setIsDisableEdit(true);
            }
            if (!profilePage && isTier1Override) {
                setAllowEdit(true);
            }
        }, [data]);
        const onNextClick = () => {
            setIsDisableEdit(false);
            const modifiedSubscription = { ...dfSubscription, ...changes } as DataUsageRights;
            SubmitModifiedSubscription(
                modifiedSubscription,
                urn,
                me,
                updateDUR,
                updateSub,
                refetch,
                clearChanges,
                history,
                'subscription-summary',
            );
        };
        return (
            <>
                <Spin spinning={!(!loading && !loadingIdentities)} style={{ top: '6rem' }}>
                    {!loading && !loadingIdentities && (
                        <div
                            className="product-approval-summary"
                            style={{ border: profilePage && 'none', paddingTop: profilePage && '20px' }}
                        >
                            <div
                                className="product-approval-content"
                                style={{ padding: '0px' }}
                            >
                                {showHeader && (
                                    <>
                                        <SummarySection
                                            title="INITIAL INFORMATION"
                                            paddingCustom={'20px'} />
                                        <Divider style={{ marginTop: '10px', background: 'black'}} />
                                    </>
                                )}
                                <DataUsageRightsContext.Provider
                                    value={{
                                        urn,
                                        original: dfSubscription,
                                        raw: dfSubscription,
                                        changes,
                                        refetch,
                                        loading,
                                        changeTab: (newTab) => {},
                                        hideDraftExit: (newVal) => {},
                                        clearChanges: () => {
                                            setChanges({});
                                        },
                                        updateRootField: (k, v) => {
                                            if (
                                                (['projectEndDate', 'projectStartDate'].includes(k) &&
                                                    dfSubscription?.[k]?.valueOf() !== v?.valueOf()) ||
                                                (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                                    dfSubscription?.[k] !== v)
                                            ) {
                                                setChanges({
                                                    ...changes,
                                                    [k]: v,
                                                });
                                            } else {
                                                const { ...newChanges } = changes;
                                                delete newChanges[k];
                                                setChanges(newChanges);
                                            }
                                        },
                                        updateDUR: (newChanges) => {
                                            let applyChanges = {};
                                            const cleanChanges = { ...changes };

                                            Object.keys(newChanges).forEach((k) => {
                                                if (
                                                    (['projectEndDate', 'projectStartDate'].includes(k) &&
                                                        dfSubscription?.[k]?.valueOf() !== newChanges[k]?.valueOf()) ||
                                                    (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                                        dfSubscription?.[k] !== newChanges[k])
                                                ) {
                                                    applyChanges = {
                                                        ...applyChanges,
                                                        [k]: newChanges[k],
                                                    };
                                                } else {
                                                    delete cleanChanges[k];
                                                }
                                            });
                                            setChanges({
                                                ...cleanChanges,
                                                ...applyChanges,
                                            });
                                        },
                                        resetRootField: (k) => {
                                            const { ...newChanges } = changes;
                                            delete newChanges[k];
                                            setChanges(newChanges);
                                        },
                                        isDisableEdit,
                                        setIsDisableEdit: (flag) => {
                                            setIsDisableEdit(flag);
                                        },
                                        subscriptionOverviewEditable,
                                        setSubscriptionOverviewEditable: (flag) => {
                                            setSubscriptionOverviewEditable(flag);
                                        },
                                        projectDetailsEditable,
                                        setProjectDetailsEditable: (flag) => {
                                            setProjectDetailsEditable(flag);
                                        },
                                        businessOverViewEditable,
                                        setBusinessOverViewEditable: (flag) => {
                                            setBusinessOverViewEditable(flag);
                                        },
                                        dataUsageEditable,
                                        setDataUsageEditable: (flag) => {
                                            setDataUsageEditable(flag);
                                        },
                                        intendedDataUsageEditable,
                                        setIntendedDataUsageEditable: (flag) => {
                                            setIntendedDataUsageEditable(flag);
                                        },
                                        dataLinksEditable,
                                        setDataLinksEditable: (flag) => {
                                            setDataLinksEditable(flag);
                                        },
                                        attachmentsEditable,
                                        setAttachmentsEditable: (flag) => {
                                            setAttachmentsEditable(flag);
                                        },
                                    }}
                                >
                                    {!subscriptionOverviewEditable && (
                                        <>
                                            <ReviewAndSubmitForm
                                                urn={urn}
                                                readOnly={!allowEdit || !canStatusAllowEdit()}
                                                approvalTab
                                                sectionToDisplay="subscription-overview"
                                                setSubscriptionOverviewEditable={setSubscriptionOverviewEditable}
                                            />
                                            <ReviewAndSubmitForm
                                                urn={urn}
                                                readOnly={true}
                                                approvalTab={true}
                                                sectionToDisplay="subscription-data-products"
                                            />
                                        </>
                                    )}
                                    <ReviewAndSubmitForm
                                        urn={urn}
                                        readOnly={true}
                                        approvalTab={true}
                                        sectionToDisplay="data-access-policies"
                                    />
                                    {subscriptionOverviewEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <ProjectInfoForm
                                                    urn={urn}
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayImportantInfo={false}
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setSubscriptionOverviewEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                    showDAG={showDAG}
                                                    setShowDAG={setShowDAG}
                                                    inlineEdit
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                    {!projectDetailsEditable && !businessOverViewEditable && (
                                        <ReviewAndSubmitForm
                                            urn={urn}
                                            readOnly={!allowEdit || !canStatusAllowEdit()}
                                            approvalTab
                                            sectionToDisplay="project-details"
                                            setProjectDetailsEditable={setProjectDetailsEditable}
                                            setBusinessOverViewEditable={setBusinessOverViewEditable}
                                        />
                                    )}

                                    {projectDetailsEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <RequestOverviewForm
                                                    urn={urn}
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayProjectOverview
                                                    displayBusinessOverview={false}
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setProjectDetailsEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                    isTier1Override={isTier1Override}
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                    {businessOverViewEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <RequestOverviewForm
                                                    urn={urn}
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayProjectOverview={false}
                                                    displayBusinessOverview
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setBusinessOverViewEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                    {!intendedDataUsageEditable && (
                                        <ReviewAndSubmitForm
                                            urn={urn}
                                            readOnly={!allowEdit || !canStatusAllowEdit()}
                                            approvalTab
                                            sectionToDisplay="intended-use"
                                            setIntendedDataUsageEditable={setIntendedDataUsageEditable}
                                        />
                                    )}
                                    {intendedDataUsageEditable && (
                                        <div>
                                            <IntendedUseForm
                                                urn=""
                                                onNextClick={() => onNextClick()}
                                                handleCancel={() => {
                                                    clearChanges();
                                                    setIntendedDataUsageEditable(false);
                                                    setIsDisableEdit(false);
                                                }}
                                                displayIntendedUse={false}
                                            />
                                            <Divider className="divider-block" />
                                        </div>
                                    )}
                                    {!dataUsageEditable && (
                                        <ReviewAndSubmitForm
                                            urn={urn}
                                            readOnly={!allowEdit || !canStatusAllowEdit()}
                                            approvalTab
                                            sectionToDisplay="data-usage"
                                            setDataUsageEditable={setDataUsageEditable}
                                        />
                                    )}
                                    {dataUsageEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <IntendedDataUsageForm
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayDataUsage
                                                    displayDataLinkDetails={false}
                                                    displayAttachments={false}
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setDataUsageEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                    {!dataLinksEditable && !attachmentsEditable && (
                                        <ReviewAndSubmitForm
                                            urn={urn}
                                            readOnly={!allowEdit || !canStatusAllowEdit()}
                                            approvalTab
                                            sectionToDisplay="data-links"
                                            setDataLinksEditable={setDataLinksEditable}
                                            setAttachmentsEditable={setAttachmentsEditable}
                                        />
                                    )}
                                    {dataLinksEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <IntendedDataUsageForm
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayDataUsage={false}
                                                    displayDataLinkDetails
                                                    displayAttachments={false}
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setDataLinksEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                    {attachmentsEditable && (
                                        <div className="data-usage-rights" style={{ backgroundColor: '#ffffff' }}>
                                            <div className="data-usage-rights-summary">
                                                <IntendedDataUsageForm
                                                    readOnly={!allowEdit || profilePage}
                                                    onNextClick={() => onNextClick()}
                                                    displayDataUsage={false}
                                                    displayDataLinkDetails={false}
                                                    displayAttachments
                                                    handleCancel={() => {
                                                        clearChanges();
                                                        setAttachmentsEditable(false);
                                                        setIsDisableEdit(false);
                                                    }}
                                                />
                                                <Divider className="divider-block" />
                                            </div>
                                        </div>
                                    )}
                                </DataUsageRightsContext.Provider>
                            </div>
                        </div>
                    )}
                </Spin>
            </>
        );
    },
);
const SubscriptionSummary = ({ properties }: { properties?: any }) => {
    const { entityData, loading } = useEntityData();


    return (
        <>
            {!loading && (
                <>
                    <SubscriptionContent
                        data={entityData}
                        loading={loading}
                        urn={entityData?.urn}
                        profilePage={properties?.profilePage}
                        isTier1Override={properties?.isTier1 || false}
                        showHeader={properties?.showHeader}
                    />
                </>
            )}
        </>
    );
};

export default SubscriptionSummary;
