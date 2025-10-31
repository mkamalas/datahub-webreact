import { useApolloClient } from '@apollo/client';
import { Alert, Form, Input, Row, Tooltip, message } from 'antd';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Link } from 'react-router-dom';
import { ColumnType } from 'antd/es/table';
import errorOutline from '../../../images/errorOutline.svg';
import openInNew from '../../../images/open_in_new.svg';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { InfoCircleOutlined } from '@ant-design/icons';
import { DataProduct, EntityType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { FormDivider } from '../components/sharedSyle';
import DataUsageRightsContext, {
    checkDuplicateSubscription,
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor,
    useRelatedSubscriptionDataUsageRights,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAideAccount } from '../useGetAideAccount';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { AccessGroupForm } from './AccessGroupForm';
import SelectedDataProducts from './SelectedDataProducts';
import {
    DataAccessPoliciesTab,
    useProductMap
} from '../../entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';

type ProjectInfoFormProps = {
    urn: string;
    readOnly?: boolean;
    onNextClick: () => any;
    displayImportantInfo: boolean;
    handleCancel: () => any;
    showDAG?: boolean;
    setShowDAG: (val: boolean) => void;
    inlineEdit?: boolean;
};

type AskIDType = {
    urn: string;
    name: string;
};

interface ImportantInfoProps {
    content: any;
}

const isJsonString = (str) => {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
};

const fetchAskIDName = (ask_id) => {
    const ifAskIdObjPresent = isJsonString(ask_id);
    const askIdName = ifAskIdObjPresent ? (JSON.parse(ask_id).name as AskIDType) : '';
    return askIdName;
};

const fetchResourceGroupName = (rG) => {
    const ifResourceGoupObjPresent = isJsonString(rG);
    const resGpName = ifResourceGoupObjPresent ? JSON.parse(rG).name : '';
    return resGpName;
};

type ProductRec = {
    platformInstance: string;
    name: string;
    description: string;
}

export const ProjectInfoForm = ({
    urn,
    readOnly,
    onNextClick,
    displayImportantInfo,
    handleCancel,
    showDAG,
    setShowDAG,
    inlineEdit,
}: ProjectInfoFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const [accessGroupMode, setAccessGroupMode] = useState<any>();
    const [resourceGroupId, setResourceGroupId] = useState<any>();
    const [dataAccessGroupName, setDataAccessGroupName] = useState<any>();
    const [dataAccessGroupId, setDataAccessGroupId] = useState<any>();
    const [aideId, setAideId] = useState<any>();
    const [applicationName, setApplicationName] = useState<any>();
    const [enableMultipleDAGs, setEnableMultipleDAGs] = useState<any>();
    const [resourceGroupAlias, setResourceGroupAlias] = useState<any>();
    const [identityData, setIdentityData] = useState<any>();
    const [isResourceGroupAdminOrContributor, setIsResourceGroupAdminOrContributor] = useState(false);
    const [applicationUrn, setApplicationUrn] = useState('');
    const [aideCompliant, setAideCompliance] = useState(true);
    const [productData, setProductData] = useState([] as ProductRec[]);

    const editors = {
        dataUsageRightsName: useFieldEditor('dataUsageRightsName'),
        delegate: useFieldEditor('delegate'),
        askID: useFieldEditor('askID'),
        resourceGroup: useFieldEditor('resourceGroup'),
        dataAccessGroup: useFieldEditor('dataAccessGroup'),
        accessGroupCount: useFieldEditor('accessGroupCount'),
        relatedDUR: useFieldEditor('relatedDUR'),
        dataActivity: useFieldEditor('dataActivity'),
        description: useFieldEditor('description'),
        projectLifecycle: useFieldEditor('projectLifecycle'),
        projectStartDate: useFieldEditor('projectStartDate'),
        projectEndDate: useFieldEditor('projectEndDate'),
        endDateInfo: useFieldEditor('endDateInfo'),
        isDURForBusinessSegment: useFieldEditor('isDURForBusinessSegment'),
        businessSegment: useFieldEditor('businessSegment'),
        businessReason: useFieldEditor('businessReason'),
        businessSponsor: useFieldEditor('businessSponsor'),
        dataLinkedOrAggregated: useFieldEditor('dataLinkedOrAggregated'),
        dataLinkedOrAggregatedInfo: useFieldEditor('dataLinkedOrAggregatedInfo'),
        dataConsumptionEnvironment: useFieldEditor('dataConsumptionEnvironment'),
        targetApplicationCompliance: useFieldEditor('targetApplicationCompliance'),
        dataModified: useFieldEditor('dataModified'),
        dataModifiedInfo: useFieldEditor('dataModifiedInfo'),
        offshoreResourcesUsed: useFieldEditor('offshoreResourcesUsed'),
        globalLegalReviewNumber: useFieldEditor('globalLegalReviewNumber'),
        owners: useFieldEditor('owners'),
        tags: useFieldEditor('tags'),
        hasSecureShareProfile: useFieldEditor('hasSecureShareProfile'),
        hasExternalParty: useFieldEditor('hasExternalParty'),
        dataProducts: useFieldEditor('dataProducts'),
    };

    const { updateDUR, changeTab, hideDraftExit } = useContext(DataUsageRightsContext);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const relatedSubscriptionDataUsageRights = useRelatedSubscriptionDataUsageRights();
    const user = useGetAuthenticatedUser();
    const isBundledSubscriptionEnabled = (user && user?.platformPrivileges?.enableBundledSubcription) || false;

    const { action } = useParams<{ action: string }>();
    const createRelated = action === 'createRelated';

    const client = useApolloClient();
    const onSubmit = async () => {
        if (!readOnly) {
            const bDuplicateName = await checkDuplicateSubscription(
                client,
                modifiedDataUsageRights?.dataUsageRightsName,
                urn
            ).then((result) => result);
            const errors = validateDataUsageRights(modifiedDataUsageRights, 1, bDuplicateName);
            if (errors.length > 0) {
                const errorHtml = errors.join(`<br />`);
                message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                return;
            }
        }
        onNextClick?.(); // enable tab
        if (displayImportantInfo) {
            changeTab('accessGroup');
        }
    };
    const entityRegistry = useEntityRegistry();

    const subscriptionNameRules = {
        dataUsageRightsName: [
            ...formInputRules.dataUsageRightsName,
            {
                validator: (_, value) =>
                    checkDuplicateSubscription(client, value?.trim(), urn).then((result) => {
                        return result === true
                            ? Promise.reject(new Error('Subscription Name must be unique'))
                            : Promise.resolve();
                    }),
            },
        ],
    };

    const {
        loading: loadingList,
        data: globalValue,
        error: errorist,
    } = useGetGlobalSettingsInfoQuery();
    useEffect(() => {
        if (!loadingList && !errorist) {
            setEnableMultipleDAGs(globalValue?.globalSettingsInfo?.enableMultipleDAGs)
        }
    }, [globalValue, loadingList, errorist]);

    // check if the application is compliant with security requirements
    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(applicationUrn || '', !applicationUrn);
    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const { data: dataProductValue } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DataProduct,
                start: 0,
                count: 1,
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: [modifiedDataUsageRights?.dataProductUrn || ''],
                            },
                        ],
                    },
                ],
            },
        },
    });

    const dpVal = dataProductValue?.search?.searchResults?.[0]?.entity as DataProduct;
    let descriptionContent = dpVal?.properties?.briefDescription || '';

    // Use useProductMap directly for both subscription modes
    const { productMap, allDcapDatasetDetails } = useProductMap(
        isBundledSubscriptionEnabled
            ? modifiedDataUsageRights?.dataProducts || []
            : [modifiedDataUsageRights?.dataProduct]
    );

    const onAccessGroupSubmit = () => {
        hideDraftExit && hideDraftExit(false);
        setShowDAG(false);
    };

    const onManageAccessGroupCancel = () => {
        hideDraftExit && hideDraftExit(false);
        setShowDAG(false);
    };

    useEffect(() => {
          let productData = [{
                platformInstance: `${modifiedDataUsageRights?.platform}-${modifiedDataUsageRights?.instance}`,
                name: modifiedDataUsageRights?.dataProductName || '',
                description: descriptionContent || ''
          }]
          setProductData(productData)
    } , [modifiedDataUsageRights?.platform, modifiedDataUsageRights?.instance, modifiedDataUsageRights?.dataProductName, descriptionContent]);


    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const ImportantInformation = (): JSX.Element => {
        const ImportantInfo = (props: ImportantInfoProps): JSX.Element => {
            return (
                <div className="imp-info-item">
                    <img src={errorOutline} alt="error" className="info-logo" />
                    <div className="info-content">{props.content}</div>
                </div>
            );
        };
        return (
            <div className="imp-info">
                {createRelated && (
                    <>
                        <Alert
                            message={
                                <div style={{ fontSize: '14px', paddingLeft: '5px' }}>
                                    This form was prefilled based on the subscription{' '}
                                    {relatedSubscriptionDataUsageRights?.dataUsageRightsName}.
                                    <br /> Please make sure to go over all fields and make necessary
                                    changes.
                                </div>
                            }
                            type="warning"
                            showIcon
                            closable
                            style={{ marginBottom: '20px' }}
                        />
                    </>
                )}

                {createRelated && (
                    <div className="platform-details" style={{ borderBottom: '2px solid #eaeff5', paddingBottom: '23px' }}>
                        <p className="box-heading">Related Subscription</p>
                        <Link
                            to={entityRegistry.getEntityUrl(
                                EntityType.DfSubscription,
                                relatedSubscriptionDataUsageRights?.urn?.toString() || '',
                            )}
                            target="_blank"
                            style={{ color: '#31629B' }}
                        >
                            <div className="dataproduct-name">
                                {relatedSubscriptionDataUsageRights?.dataUsageRightsName}{' '}
                                <img src={openInNew} alt="open new" className="open-in-new-logo" />
                            </div>
                        </Link>
                    </div>
                )}
            </div>
        );
    };
    const [showResourceGroupDropdown, setShowResourceGroupDropdown] = useState(false);

    const getParentCall = (data) => {
        setShowResourceGroupDropdown(data);
    };

    const columns: ColumnType<any>[] = [
        {
            title: 'Product Name',
            dataIndex: 'name',
            render: (text, record: any) => (
                <>
                    <div
                        style={{
                            maxWidth: '250px',
                            overflowWrap: 'break-word',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        <Link
                            className="content-name"
                            to={entityRegistry.getEntityUrl(
                                EntityType.DataProduct,
                                modifiedDataUsageRights?.dataProductUrn?.toString() || '',
                            )}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            <Tooltip title={record.name} placement="topLeft">
                                {record?.name}
                            </Tooltip>
                        </Link>
                    </div>
                    <div className="id-font">{record?.uniqueId || ''}</div>
                </>
            ),
        },
        {
            title: 'Platform Instance',
            dataIndex: 'platformInstance',
        },
        {
            title: 'Brief Description',
            dataIndex: 'description',
        },
    ];
    const accessGroupProp = {
        dataAccessGroupName: dataAccessGroupName || '',
        dataAccessGroupId,
        onCancel: onManageAccessGroupCancel,
        onSubmit: onAccessGroupSubmit,
        mode: accessGroupMode,
        resourceGroupId: resourceGroupId || '',
        aideId,
        resourceGroupAlias,
        applicationName: applicationName || '',
        hcdpIdentityData: identityData || [],
        subscriptionForm: true,
        inlineEdit,
    };

    {
        return (
            <>
                <div className="main-information-tab">
                    <Form
                        form={form}
                        layout="vertical"
                        fields={[
                            { name: 'dataUsageRightsName', value: editors.dataUsageRightsName.current },
                            { name: 'accessGroupCount', value: editors.accessGroupCount.current },
                            { name: 'dataProducts', value: editors.dataProducts.current },
                        ]}
                        onFieldsChange={(fields) => {
                            fields.forEach(({ name, value }) => {
                                if (editors[name as string].current !== value) {
                                    editors[name as string].updateField(value);
                                }
                            });
                        }}
                        onFinish={onSubmit}
                    >
                        {displayImportantInfo && (
                            <div style={{ height: 'fit-content' }}>
                                <ImportantInformation />
                            </div>
                        )}
                        {readOnly && (
                            <div className="validation-box">
                                <>
                                    <InfoCircleOutlined
                                        style={{
                                            color: '#FAAD14',
                                            height: '14px',
                                            width: '14px',
                                            padding: '20px 25px 0px 5px',
                                        }}
                                    />
                                    <span className="validation-text">
                                        Resource Group and Access Group can not be changed in subscription. For this
                                        type
                                        <br />
                                        of changes you will have to submit a new subscription and cancel the current
                                        one. Cancel Subscription
                                    </span>
                                </>
                            </div>
                        )}
                        <div>
                            <Form.Item
                                style={{ paddingTop: '15px' }}
                                name="dataUsageRightsName"
                                label={
                                    <CustomFormElementTitle
                                        title="Subscription name"
                                        tooltip={
                                            <div>A unique identifier for the subscription to the data product</div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={subscriptionNameRules.dataUsageRightsName}
                            >
                                <Input
                                    className="input-box"
                                    size="large"
                                    disabled={readOnly}
                                    style={{ fontSize: '16px', borderRadius: '4px', border: '1px solid black' }}
                                />
                            </Form.Item>
                            <SelectedDataProducts
                                allowEdit={!readOnly}
                                isBundledSubscriptionEnabled={isBundledSubscriptionEnabled}
                            />
                            <Form.Item name="dataProducts" required rules={formInputRules.dataProducts} />
                            {allDcapDatasetDetails.length > 0 && (
                                <div style={{ width: '98%' }}>
                                    <Alert 
                                        message="There are Data Access Policies associated with Datasets of the selected Data Product(s). Please review the policies as they will affect the final Data Access."
                                        type="warning"
                                        showIcon
                                        style={{ marginBottom: '24px' }}
                                    />
                                    <div style={{ marginBottom: '16px' }}>
                                        <CustomFormElementTitle 
                                            title={"Review Policies associated with the selected Data Products:"}
                                        />
                                    </div>
                                    <DataAccessPoliciesTab 
                                        datasetObjects={allDcapDatasetDetails}
                                        productMapEntry={productMap}
                                    />
                                </div>
                            )}

                        </div>
                        {displayImportantInfo ? (
                            <FormDivider height="fit-content" className="form-button-section-white">
                                <Row className="operation-first-screen">
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        type="primary"
                                        htmlType="submit"
                                        className="continue-button"
                                        id="subscribe-product-projectinfo-continue"
                                    >
                                        Continue
                                    </NewStyledButton>
                                </Row>
                            </FormDivider>
                        ) : (
                            <Row className="overview-sec-screen">
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    style={{ float: 'left' }}
                                    onClick={handleCancel}
                                    id="subscribe-product-projectinfo-cancel"
                                >
                                    Cancel
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    type="primary"
                                    htmlType="submit"
                                    style={{ marginLeft: '78%' }}
                                    id="subscribe-product-projectinfo-submit"
                                >
                                    Submit
                                </NewStyledButton>
                            </Row>
                        )}
                    </Form>
                </div>
            </>
        );
    }
};