/* eslint-disable @typescript-eslint/dot-notation */
import React, { useMemo, useState } from 'react';
import { Button, Divider, Modal, Spin, Tabs, Image, Space } from 'antd';
import { useLocation } from 'react-router-dom';
import { useParams } from 'react-router';
import './DataAssetRegistrationPage.less';
import styled from 'styled-components';
import useEntityRegistry from '../../useEntityRegistry';
import { DataAssetMainInformation } from './DataAssetMainInformation';
import { DataAssetDocumentation } from './DataAssetDocumentation';
import { DataAssetClassification } from './DataAssetClassification';
import { DataAssetReviewAndSubmit } from './DataAssetReviewAndSubmit';
import DataAssetContext, { DataAsset, queryResultToDataAsset } from './DataAssetContext';
import { useGetDataAssetQuery } from '../../../graphql/dataAsset.generated';
import { ExitProductModal } from '../productRegistration/ExitProductModal';
import { DataAssetDraft } from './DataAssetDraft';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { defaultDataAssetMarkdownValue } from '../shared';
import questionMark from '../../../images/wrapper.svg';
import { InstructionsModal } from '../productRegistration/InstructionsModal';


export const DataAssetRegistrationPage = () => {
    const { urn } = useParams<{ urn: string }>();
    const location = useLocation();
    const entityRegistry = useEntityRegistry();
    const [activeTabKey, setActiveTabKey] = useState(location.state?.activeTab || 'mainInformation');
    const [disableTab, setDisableTab] = useState([false, true, true, true, true]);
    const [showSaveDraftModal, setShowSaveDraftModal] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [allowEdit, setAllowEdit] = useState(false);
    const [saving, setSaving] = useState(false);
    const [changes, setChanges] = useState<Partial<DataAsset>>({});
    const user = useGetAuthenticatedUser();
    const [showInstructions, setShowInstructions] = useState(false);

    const enableTab = (value) => {
        if (value) {
            setDisableTab((curTabs) => {
                const newTabs = [...curTabs];
                newTabs[value] = false;
                newTabs[value - 1] = false;
                return newTabs;
            });
        }
    };

    const { loading, error, data, refetch } = useGetDataAssetQuery({
        variables: { urn },
        skip: urn === 'new',
    });

    const onTabChange = (activeKey) => {
        setActiveTabKey(activeKey);
    };

    const dataAssetOriginal = useMemo<DataAsset | undefined>(() => {
        if (urn === 'new') {
            setAllowEdit(true);
            return {
                name: '',
                briefDescription: '',
                description: defaultDataAssetMarkdownValue,
                isDescriptionJson: true,
                dataProducts: [],
                domainSubDomains: [],
                appID: '',
                platformInstance: [],
                // Ex: platformInstance: JSON.stringify({
                //     platformUrn: 'urn:li:dataPlatform:kafka',
                //     platformInstanceUrn: 'urn:li:dataPlatformInstance:(urn:li:dataPlatform:kafka,kafka-topics-onprem)',
                //     name: 'Kafka - Kafka-topics-onprem',
                // }),
                padu: null,
                hasPIIData: '',
                hasPHIData: '',
                hasPCIData: '',
                owners: [],
                tags: {},
                terms: {},
                // Ex: population: JSON.stringify({
                //     urn: 'urn:li:glossaryTerm:Population.Global',
                //     name: 'Global',
                // }),
                population: [],
                technicalOwner: [],
                technicalSteward: [],
                businessSteward: [],
                hasOffshore: 'true', // default to true
                hasExternalAccess: 'false', // default to false
                deIdentificationQ: 'true',
                aggregationQ: 'true',
                researchQ: 'true',
                confidentialProprietaryQ: 'true',
                licensedQ: '',
                dataAssetStatus: '',
                isDeidentificationRestrictionAttested: false,
                isAggregationRestrictionAttested: false,
                isResearchRestrictionAttested: false,
                isOffshoreRestrictionAttested: false,
                isExternalAccessAttested: false,
                createdBy: '',
                createdAt: 0,
            }
        };

        data?.dataAsset?.ownership?.owners?.forEach((owner) => {
            if (owner?.owner?.urn === user?.corpUser.urn) {
                setAllowEdit(true);
            }
        });
    
        return queryResultToDataAsset(data?.dataAsset, entityRegistry,);
    }, [loading, urn, data, loading, error, data, user]);

    const hideDraft = () => {
       return !(dataAssetOriginal?.dataAssetStatus === 'DRAFT' || dataAssetOriginal?.dataAssetStatus === '');
    };

    const Instructions = () => {
        const LogoImage = styled(Image)`
            display: inline-block;
            height: 10px;
        `;
        LogoImage.defaultProps = {
            preview: false,
        };
        return (
            <div>
                <Divider className="DividerLarge" />
                <Space>
                <LogoImage src={questionMark} className="instructions-logo"/>
                <button type="button" onClick={() => setShowInstructions(true)}>
                    <span className="instructions-link">Instructions</span>
                </button>
                </Space>
                <InstructionsModal
                    modalTitle="Instructions"
                    modalOkText="OK"
                    modalVisible={showInstructions}
                    setModalVisible={setShowInstructions}
                    entityType="DataAsset"
                />
            </div>
        );
    };

    return (
        <Spin spinning={loading || saving}>
            <DataAssetContext.Provider
                value={{
                    urn,
                    raw: data?.dataAsset,
                    original: dataAssetOriginal,
                    changes,
                    refetch,
                    loading,
                    saving,
                    setSaving: (newSaving) => {
                        setSaving(newSaving);
                    },
                    changeTab: (newTab) => {
                        setActiveTabKey(newTab);
                    },
                    clearChanges: () => {
                        setChanges({});
                    },
                    updateRootField: (k, v) => {
                        const merged = { ...dataAssetOriginal, ...changes };
                        if (merged?.[k] !== v) {
                            setChanges({
                                ...changes,
                                [k]: v,
                            });
                        }
                    },
                    updateDataset: (newChanges) => {
                        setChanges({
                            ...changes,
                            ...newChanges,
                        });
                    },
                    resetRootField: (k) => {
                        const { ...newChanges } = changes;
                        delete newChanges[k];
                        setChanges(newChanges);
                    },
                }}
            >
                <div className="Product-Registration">
                    <ExitProductModal
                        visible={showExitModal}
                        onClose={() => {
                            setShowExitModal(false);
                        }}
                    />
                    <DataAssetDraft
                        visible={showSaveDraftModal}
                        onClose={() => {
                            setShowSaveDraftModal(false);
                        }}
                        dataAssetUrn={urn}
                    />
                    <div className='dataAssetHeading'>
                        <p className='dataAssetTitle'>Data Asset Registration Form</p>
                        <Button
                            className="save-draft-btn"
                            onClick={() => setShowSaveDraftModal(true)}
                            hidden={hideDraft()}
                            id='register-data-asset-save-draft'
                        >
                            Save Draft
                        </Button>
                        <Button
                            className="exit-btn"
                            onClick={() => setShowExitModal(true)}
                            id='register-data-asset-exit'
                        >
                            Exit Form
                        </Button>
                    </div>
                    <Divider className="DividerLarge" />
                    <Tabs
                        type="line"
                        activeKey={activeTabKey}
                        tabPosition="left"
                        onChange={onTabChange}
                        tabBarExtraContent={<Instructions />}
                        className="data-asset-tabs"
                    >
                        <Tabs.TabPane
                            tab={
                                <>
                                    <div className="img-circle-white light-blue">1</div>
                                    <span className="light-blue">Main Information</span>
                                </>
                            }
                            key="mainInformation"
                        >
                            <DataAssetMainInformation 
                                allowEdit={allowEdit}
                                origin="mainInformation"
                                onNextClick={() => enableTab(2)}
                                handleCancel={() => {}}
                            />
                        </Tabs.TabPane>
                        <Tabs.TabPane
                            tab={
                                <>
                                    <div className="img-circle-white light-blue">2</div>
                                    <span className="light-blue">Documentation</span>
                                </>
                            }
                            key="documentation"
                            disabled={(disableTab[2])}
                        >
                            <DataAssetDocumentation 
                                allowEdit={allowEdit}
                                origin="documentation"
                                onNextClick={() => enableTab(3)}
                                handleCancel={() => {}}
                            />
                        </Tabs.TabPane>
                        <Tabs.TabPane
                            tab={
                                <>
                                    <div className="img-circle-white light-blue">3</div>
                                    <span className="light-blue">Classifications</span>
                                </>
                            }
                            key="classifications"
                            disabled={(disableTab[3])}
                        >
                            <DataAssetClassification 
                                allowEdit={allowEdit}
                                origin="classifications"
                                onNextClick={() => enableTab(4)}
                                handleCancel={() => {}}/>
                        </Tabs.TabPane>
                        <Tabs.TabPane
                            tab={
                                <>
                                    <div className="img-circle-white light-blue">4</div>
                                    <span className="light-blue">Review & Submit</span>
                                </>
                            }
                            key="reviewAndSubmit"
                            disabled={(disableTab[4])}
                        >
                            <DataAssetReviewAndSubmit allowEdit={allowEdit} />
                        </Tabs.TabPane>
                    </Tabs>
                </div>
            </DataAssetContext.Provider>
        </Spin>
    );
};
