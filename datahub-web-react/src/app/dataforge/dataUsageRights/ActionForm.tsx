import useEntityRegistry from '@src/app/useEntityRegistry';
import { formInputRules, validateBundledSubscription, useEditedBundledSubscription, useBundledSubscriptionContext, useFieldEditor, BundledSubscription } from '@src/providers/BundledSubscriptionContext';
import { DatePicker, Divider, Form, Input, message, Radio, Select, Space, Tag } from 'antd';
import { useLocation } from 'react-router';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import { DataProduct, DfSubscriptionBundle, DfSubscriptionUpgrades, EntityType, Maybe, ProductStatus, SubscriptionUpgradeStatus, SubscriptionStatus } from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { FileSelect } from './FileSelect';
import ManageProducts from './ManagingProducts';
import ProductPlatformInstancesSummary from './ProductsPlatformInstancesSummary';
import SelectIcon from '../../../images/SelectIcon.png';
import { DownOutlined } from '@ant-design/icons';
import moment from 'moment';
import { useEffect, useState } from 'react';
import { Datetime } from '@src/app/search/filters/DateRangeMenu/useDateRangeFilterValues';
import { useGetSearchDataProductsWithRelationshipsQuery } from '@src/graphql/search.generated';

const SectionHeaderContainer = styled.p`
    font-family: Graphik UHG;
    font-size: 20px;
    font-weight: bold;
    line-height: 28px;
    text-align: left;
    color: rgba(0, 0, 0, 0.85);
    padding-left: 0px !important;
    margin-bottom: 0px !important;
    padding-top: 40px !important;
    margin: 24px 0 !important;
`;

const CustomFormItemContentContainer = styled.div`
    font-weight: 400;
    font-size: 14px;
    line-height: 16px;
    font-family: 'Enterprise Sans VF';
    color: black;
    margin-bottom: 24px;
`;

type ActionFormProps = {
    urn: string;
    rootTaskGroupUrn: string;
    scenario: string;
    readOnly?: boolean;
    onNextClick: () => void;
};


function getUpgradesStatus(dfSubscriptionUpgrades: Maybe<DfSubscriptionUpgrades> | undefined, rootTaskGroupUrn: string) {
    // for every set in array dfSubscriptionUpgrades, find which has the latest status and return that status
    let mostRecentTimestamp;
    let mostRecentStatus;
    dfSubscriptionUpgrades?.upgrades?.forEach((upgrade) => {
        if (upgrade?.taskGroup?.info?.rootTaskGroup?.urn == rootTaskGroupUrn)  {
            if (!mostRecentTimestamp || moment(upgrade?.creationTimestamp).isAfter(moment(mostRecentTimestamp))) {
                mostRecentTimestamp = upgrade?.creationTimestamp;
                mostRecentStatus = upgrade?.status as SubscriptionUpgradeStatus;
            }
        }
    })
    return mostRecentStatus;
}


function formatDataProductsForUpgrade(latestProductVersionMap: Record<string, any>, associatedSubscriptions: DfSubscriptionBundle['associatedSubscriptions'] | undefined, rootTaskGroupUrn: string) {
    const newTableData = [] as any;
    const pushToTableData = (uniqueId, instanceId, product, platformNameCapitalized, startDate, endDate, subscriptionUrn, status) => {
        newTableData.push({
            key: `${uniqueId}|${instanceId}`,
            value: {
                productUrn: product?.urn || '',
                productVersion: product?.productVersion || '',
                name: product?.name || '',
                platform: platformNameCapitalized || '',
                instance: instanceId || '',
                startDate: startDate || moment(undefined).format('MM/DD/YYYY'),
                endDate: endDate || moment(undefined).format('MM/DD/YYYY'),
                subscriptionUrn: subscriptionUrn || '',
                status: status,
            },
            label: `${product?.name} ${product?.productVersion} - ${platformNameCapitalized} - ${instanceId}`,
        });
    };
        
    // find if the subscription is on the latest Version of the data product
    associatedSubscriptions?.forEach((result) => {
        if (result?.dfSubscriptionMVP?.status !== SubscriptionStatus.Active &&
            result?.dfSubscriptionMVP?.status !== SubscriptionStatus.Expired) {
            return;
        }
        const modality = result?.dfSubscriptionMVP?.dataProductModality;
        const instanceKey = modality?.platformInstance?.urn || modality?.platformInstance?.instanceId;
        const uniqueId = modality?.dataProduct?.properties?.uniqueId || '';
        const modalityKey = `${uniqueId} - ${instanceKey}`;
        const modalityData = latestProductVersionMap[modalityKey];
        const latestStatus = getUpgradesStatus(result?.dfSubscriptionUpgrades, rootTaskGroupUrn);

        // if the urn is not the same as the latest version, push to the newTableData
        if ((modalityData && modalityData.urn != modality?.dataProduct?.urn) ||
             latestStatus === SubscriptionUpgradeStatus.AutoApproved) {
            const platformName = modality.platformInstance?.platform?.properties?.displayName || modality.platformInstance?.platform?.name || '';
            const platformNameCapitalized = platformName.charAt(0).toUpperCase() + platformName.slice(1);
            const startDate = result?.dfSubscriptionMVP?.startDate;
            const endDate = result?.dfSubscriptionMVP?.endDate;
            const subscriptionUrn = result?.urn || '';
            pushToTableData(uniqueId, modality?.platformInstance?.instanceId, modalityData, platformNameCapitalized, startDate, endDate, subscriptionUrn,latestStatus);
        }
    })
    return newTableData.map((item) => ({
        label: item.label,
        value: JSON.stringify(item.value),
    }));
}

function formatDataProductsForExtension(data: any) {
    const newTableData = [] as any;
    data?.map((result, index) => {
        const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
        const platform =
            result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
            result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
            '';
        const instance =
            result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
            result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
            '';
        const startDate = moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY');
        const endDate = moment(result?.dfSubscriptionMVP?.endDate).format('MM/DD/YYYY');
        newTableData.push({
        key: index,
            value: {
                productUrn: product?.urn || '',
                productVersion: product?.properties?.productVersion || '',
                name: product?.name || '',
                platform: platform  || '',
                instance: instance  || '',
                startDate: startDate || moment(undefined).format('MM/DD/YYYY'),
                endDate: endDate || moment(undefined).format('MM/DD/YYYY'),
                subscriptionUrn: result?.urn || '',
            },
            label: `${product?.name} ${product?.properties?.productVersion} - ${platform} - ${instance}`,
        })
    })
        
    
    return newTableData.map((item) => ({
        label: item.label,
        value: JSON.stringify(item.value),
    }));
}

const ActionForm = (props: ActionFormProps) => {
    const { urn, rootTaskGroupUrn, scenario, readOnly, onNextClick } = props;

    const modifiedBundledSubscription = useEditedBundledSubscription();
    const editors = {
        attachments: useFieldEditor('attachments'),
    };
    const valudationAndNext = () => {
        const isExtension = modifiedBundledSubscription.extendAccessTimeline.toString() || false.toString();
        const extensionErrors = isExtension ? validateBundledSubscription(modifiedBundledSubscription, 1) : [];
        switch (scenario) {
            case 'Extension':
                const errors = validateBundledSubscription(modifiedBundledSubscription, 1);
                if (errors.length > 0) {
                    const errorHtml = errors.join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }
                break;
            case 'Upgrade':
                const upgradeErrors = validateBundledSubscription(modifiedBundledSubscription, 2);
                if (isExtension === 'false' && upgradeErrors.length > 0) {
                    const errorHtml = upgradeErrors.join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }
                if ((isExtension === 'true' && extensionErrors.length > 0) || upgradeErrors.length > 0) {
                    const errorHtml = extensionErrors.join(`<br />`) + `<br />` + upgradeErrors.join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }
                if (modifiedBundledSubscription.extendAccessTimeline.valueOf().toString() == false.valueOf().toString()) {
                    modifiedBundledSubscription.extensionProducts = [];
                    modifiedBundledSubscription.extensionExplanation = '';
                    modifiedBundledSubscription.currentProgress = '';
                    modifiedBundledSubscription.additionalTimeRisks = '';
                    modifiedBundledSubscription.extensionEndDate = moment(null);
                }
                break;
            case 'Addition':
                const additionErrors = validateBundledSubscription(modifiedBundledSubscription, 3);
                if (isExtension === 'false' && additionErrors.length > 0) {
                    const errorHtml = additionErrors.join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }
                if ((isExtension === 'true' && extensionErrors.length > 0) || additionErrors.length > 0) {
                    const errorHtml = extensionErrors.join(`<br />`) + `<br />` + additionErrors.join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }
                break;
            default:
                break;
        }
        onNextClick();
    }

    return (
        <div className="action-form multi-tab-form">
            <div className="content-wrapper">
                <SubscriptionBundleInfoSection />
                <Form
                    className="action-form"
                    layout="vertical"
                    fields={[{ name: 'attachments', value: editors.attachments.current }]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            editors[name as string].updateField(value);
                        });
                    }}
                >
                    <>

                        {scenario === 'Extension' && <ExtensionDetailsSection readOnly={readOnly} upgradedProducts={[]} />}
                        {scenario === 'Upgrade' && <UpgradeDetailsSection readOnly={readOnly} rootTaskGroupUrn={rootTaskGroupUrn}/>}
                        {scenario === 'Addition' && <AdditionalDetailsSection readOnly={readOnly} />}
                    </>
                    <AttachmentsSection />
                </Form>
            </div>
            <div className="action-form action-buttons">
                <NewStyledButton isPrimary baseColor="#0066F5" onClick={valudationAndNext}>
                    Next
                </NewStyledButton>
            </div>
        </div>
    );
};

export default ActionForm;

const SubscriptionBundleInfoSection = () => {
    const entityRegistry = useEntityRegistry();

    const { rawData, loading, urn } = useBundledSubscriptionContext();
    const entityName = rawData?.info?.name || '';

    return (
        <div className="section subscription-bundle-details">
            <CustomFormElementTitle title="Subscription name" />
            <CustomFormItemContentContainer style={{ paddingTop: '8px' }}>
                <div className="dataproduct-name">
                    <Link
                        target="_blank"
                        style={{ color: '#0066F5', fontWeight: 600 }}
                        to={entityRegistry.getEntityUrl(EntityType.DfSubscriptionBundle, urn || '')}
                    >
                        {entityName || ''}
                    </Link>
                </div>
            </CustomFormItemContentContainer>

            <CustomFormElementTitle
                title="Data Products and Platform Instances"
                tooltip={'Data Products and Platform Instances'}
            />
            <CustomFormItemContentContainer>
                <ProductPlatformInstancesSummary
                    properties={{
                        entityData: rawData as DfSubscriptionBundle,
                        loading: loading,
                    }}
                />
            </CustomFormItemContentContainer>
        </div>
    );
};

const AddDataProductsCustomFormItem = () => {
    const location = useLocation();
    const selectedCartItems = location?.state?.selectedCartItems;
    return (
        <div className="add-products-selection-form">
            <CustomFormElementTitle title="Choose the Data Product(s) to add to this subscription" isRequired />
            <ManageProducts selectedCartItems={selectedCartItems} />
        </div>
    );
};

const ExtensionDetailsSection = ({readOnly, upgradedProducts}) => {
    const { rawData, original, updateRootField} = useBundledSubscriptionContext();

    const [form] = Form.useForm();
    const editors = {
        extensionProducts: useFieldEditor('extensionProducts'),
        extensionStartDate: useFieldEditor('extensionStartDate'),
        extensionEndDate: useFieldEditor('extensionEndDate'),
        extensionExplanation: useFieldEditor('extensionExplanation'),
        currentProgress: useFieldEditor('currentProgress'),
        additionalTimeRisks: useFieldEditor('additionalTimeRisks'),
        chosenUpgradeProductVersion: useFieldEditor('chosenUpgradeProductVersion'),
    };
    const { RangePicker } = DatePicker;
    const [startDate, setStartDate] = useState<Datetime>(null);
    const [endDate, setEndDate] = useState<Datetime>(null);

    useEffect(() => {
        let earliestStartDate, latestEndDate;
        if (editors.extensionProducts.current && editors.extensionProducts.current.length === 0) {
            if (startDate !== null && endDate !== null) {
                setStartDate(null);
                setEndDate(null);
            }
        }
        // If there is a change in the extension products, recalculate the start and end dates
        else if (editors.extensionProducts.current && editors.extensionProducts.current != original?.extensionProducts) {
            editors.extensionProducts.current && editors.extensionProducts.current.forEach((product) => {
                const startDate = JSON.parse(product).startDate;
                const endDate = JSON.parse(product).endDate;
                // Calculate the earliest start date
                if (!earliestStartDate || moment(startDate).isBefore(moment(earliestStartDate))) {
                    earliestStartDate = startDate;
                }
                // Calculate the latest end date
                if (!latestEndDate || moment(endDate).isAfter(moment(latestEndDate))) {
                    latestEndDate = endDate;
                }
                setStartDate(moment(new Date(earliestStartDate), 'MM/DD/YYYY'));
                updateRootField('extensionStartDate', moment(new Date(earliestStartDate), 'MM/DD/YYYY'));
            })
        // If there are products selected from context, set the start and end dates to the original values
        } else if (original?.extensionStartDate && original?.extensionEndDate && editors.extensionProducts.current !== undefined) {
            setStartDate(moment(original.extensionStartDate, 'MM/DD/YYYY'));
            setEndDate(moment(original.extensionEndDate, 'MM/DD/YYYY'));
        }
    }, [editors.extensionProducts.current]);

    // use effect to recalculate the start and end dates when the chosenUpgradeProductVersion changes
    useEffect(() => {
        let earliestStartDate, latestEndDate;
        if (editors.chosenUpgradeProductVersion.current && 
            editors.chosenUpgradeProductVersion.current.length) {
            editors.chosenUpgradeProductVersion.current && editors.chosenUpgradeProductVersion.current.forEach((product) => {
                const startDate = JSON.parse(product).startDate;
                const endDate = JSON.parse(product).endDate;
                // Calculate the earliest start date
                if (!earliestStartDate || moment(startDate).isBefore(moment(earliestStartDate))) {
                    earliestStartDate = startDate;
                }
                // Calculate the latest end date
                if (!latestEndDate || moment(endDate).isAfter(moment(latestEndDate))) {
                    latestEndDate = endDate;
                }
                // if original has extensionStartDate and extensionEndDate, use those values
                if (original?.extensionStartDate && original?.extensionEndDate) {
                    latestEndDate = original.extensionEndDate;
                }
                setStartDate(moment(new Date(earliestStartDate), 'MM/DD/YYYY'));
                setEndDate(moment(new Date(latestEndDate), 'MM/DD/YYYY'));
            })
        }
        if (editors.extensionProducts.current && editors.extensionProducts.current.length  === 0) {
            setStartDate(null);
            setEndDate(null);
        }
    }, [editors.chosenUpgradeProductVersion.current]);


    useEffect(() => {
        updateRootField('extensionStartDate', startDate);
        updateRootField('extensionEndDate', endDate);
    }, [startDate, endDate]);

    // filter the dataProductList to only include products not in dataProductsInBundle as true options for upgrade
    const dataProductsForExtension = rawData?.info?.associatedSubscriptions?.filter((result) => {
        const endDate = result?.dfSubscriptionMVP?.endDate;
        return [SubscriptionStatus.Active, SubscriptionStatus.Expired].includes(result?.dfSubscriptionMVP?.status) &&
                endDate && moment(endDate).isBetween(moment(), moment().add(30, 'days'), 'day', '[]');
    });

    const extensionProductsList = formatDataProductsForExtension(dataProductsForExtension)
    const [productsEligibleforUpgradeAndExtension, setProductsEligibleforUpgradeAndExtension] = useState<DataProduct[]>([]);
    const [upgradeProductsExtensionEligible, setUpgradeProductsExtensionEligible] = useState<DataProduct[]>([]);

    useEffect(() => {
        if (upgradedProducts?.length) {
            // Find intersection of upgradedProducts and extensionProductsList based on subscriptionUrn
            const upgradedSubUrns = upgradedProducts.map((product) => JSON.parse(product).subscriptionUrn);
            const extensionSubUrns = extensionProductsList.map((product) => JSON.parse(product.value).subscriptionUrn);
            const intersectionSubUrns = upgradedSubUrns.filter((urn) => extensionSubUrns.includes(urn));

            // Filter upgradedProducts to include only those in the intersection
            const filteredProducts = upgradedProducts.filter((product) => 
                intersectionSubUrns.includes(JSON.parse(product).subscriptionUrn)
            );
            setProductsEligibleforUpgradeAndExtension(filteredProducts);
        }
    }, [upgradedProducts]);


    // useEffect to set the product label and value of products eligible for an Extension if in current upgrade list
    useEffect(() => {
        let overrideEditor : Map<string,string> = new Map();
        let updatedExtensionProductsList;
        if (productsEligibleforUpgradeAndExtension?.length > 0) {
            // Create a map for quick lookup of subscriptionUrn from productsEligibleforUpgradeAndExtension
            const newProductsMap = new Map(
                productsEligibleforUpgradeAndExtension.map((newProduct) => {
                    const parsedProduct = JSON.parse(newProduct as any);
                    return [parsedProduct.subscriptionUrn, parsedProduct];
                })
            );            

            // Update extensionProductsList by replacing matching entries with new entries
            updatedExtensionProductsList = extensionProductsList
                .filter((existingProduct) => {
                    const existingParsedProduct = JSON.parse(existingProduct.value);
                    const newParsedProduct = newProductsMap.get(existingParsedProduct.subscriptionUrn);
                    if (newParsedProduct) {
                        return !(newParsedProduct?.status == SubscriptionUpgradeStatus.AutoApproved);
                    }
                    return true;
                })
                .map((existingProduct) => {
                const existingParsedProduct = JSON.parse(existingProduct.value);
                const newParsedProduct = newProductsMap.get(existingParsedProduct.subscriptionUrn);

                // If a matching subscriptionUrn is found, replace the existing entry
                if (newParsedProduct) {
                    const newProduct =  JSON.stringify({
                        productUrn: newParsedProduct.productUrn,
                        productVersion: newParsedProduct.productVersion,
                        name: newParsedProduct.name,
                        platform: newParsedProduct.platform,
                        instance: newParsedProduct.instance,
                        startDate: newParsedProduct.startDate,
                        endDate: newParsedProduct.endDate,
                        subscriptionUrn: newParsedProduct.subscriptionUrn,
                        status: newParsedProduct.status, 
                    });
                    overrideEditor.set(existingProduct.value, newProduct);
                    return {
                        label: `${newParsedProduct.name} ${newParsedProduct.productVersion} - ${newParsedProduct.platform} - ${newParsedProduct.instance}`,
                        value: newProduct,
                    };
                }
                // If no match is found, retain the existing entry
                return existingProduct;
            });

        }
        // Update the state with the modified list
        setUpgradeProductsExtensionEligible(updatedExtensionProductsList);
        const currentExtensionProducts = editors.extensionProducts.current;
        if (currentExtensionProducts) {
            let newExtensionProducts = currentExtensionProducts.map((currentExtensionProduct) => {
                if(overrideEditor.has(currentExtensionProduct)) {
                    return overrideEditor.get(currentExtensionProduct);
                }
                return currentExtensionProduct;
            });

            const extensionEligibleProducts = updatedExtensionProductsList && updatedExtensionProductsList.length > 0 ? updatedExtensionProductsList : extensionProductsList;

            newExtensionProducts = newExtensionProducts.map((newExtensionProduct) => {
                const parsedNewExtensionProduct = JSON.parse(newExtensionProduct as string);
                const eligibleProduct = extensionEligibleProducts.filter((eligibleProduct) => {
                    const parsedEligibleProduct = JSON.parse(eligibleProduct.value);
                    return parsedEligibleProduct.subscriptionUrn === parsedNewExtensionProduct.subscriptionUrn;
                });
                if (eligibleProduct && eligibleProduct.length > 0) {
                    return eligibleProduct[0].value;
                } else {
                    return null;
                }
            }).filter((product) => product !== null);

            updateRootField('extensionProducts', [...new Set(newExtensionProducts)]);
        }
    }, [productsEligibleforUpgradeAndExtension]);

    const hasProductsUpgradeAndExtension = upgradeProductsExtensionEligible && upgradeProductsExtensionEligible.length > 0;

    return (
        <div className="section extension-details">
            <SectionHeaderContainer>
                Extension Details
            <Divider style={{ marginTop: '4px'}} className="form-divider-small" />
            </SectionHeaderContainer>
            <Form
                form={form}
                layout="vertical"
                fields={[
                    { name: 'extensionProducts', value: editors.extensionProducts.current },
                    { name: 'extensionStartDate', value: editors.extensionStartDate.current },
                    { name: 'extensionEndDate', value: editors.extensionEndDate.current },
                    { name: 'extensionExplanation', value: editors.extensionExplanation.current },
                    { name: 'currentProgress', value: editors.currentProgress.current },
                    { name: 'additionalTimeRisks', value: editors.additionalTimeRisks.current },
                ]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        editors[name as string].updateField(value);
                    });
                }}
            >
                <Form.Item
                    rules={formInputRules.extensionProducts}
                    name="extensionProducts"
                    required
                    label={
                        <CustomFormElementTitle
                            title="Choose the Data Product(s) to extend access"
                            isRequired
                            tooltip={'filler'}
                        />
                    }
                >
                    <Select
                        size="large"
                        style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px' }}
                        mode="multiple"
                        value={editors.extensionProducts.current}
                        options={hasProductsUpgradeAndExtension ? upgradeProductsExtensionEligible : extensionProductsList}
                        disabled={false}
                        showArrow={true || <img src={SelectIcon} alt="select" />}
                        suffixIcon={<DownOutlined/>}
                        placeholder={'Please Select'}
                    />
                </Form.Item>
                <Form.Item 
                    required 
                    rules={formInputRules.extensionEndDate}
                    label={
                        <CustomFormElementTitle
                            title="Data access timeline"
                            isRequired
                            tooltip={'filler'}
                        />
                    }>
                    <RangePicker
                        format="MM/DD/YYYY"
                        disabled={editors?.extensionProducts.current?.length > 0 ? [true, false] : [true, true]}
                        placeholder={['Start Date', 'End Date']}
                        style={{ width: '420px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px'}}
                        value={[startDate, endDate]}
                        onChange={(d: any) => {
                            if(d[0] && d[1]) {
                                setStartDate(moment(d[0]).startOf('day')),
                                setEndDate(moment(d[1]).endOf('day')),
                                updateRootField('extensionEndDate', moment(d[1]).utcOffset(0, true).endOf('day'));
                            } else if (d[0] && d[1] == null) {
                                updateRootField('extensionEndDate', null);
                            }
                        }}
                        disabledDate={(d) =>
                            !d ||
                            d.isSameOrBefore(startDate) ||
                            d.isAfter(moment().add(1, 'year').endOf('day'))                       
                        }
                    />
                </Form.Item>
                <Form.Item
                    name="extensionExplanation"
                    required
                    rules={formInputRules.extensionExplanation}
                    label= {<CustomFormElementTitle title="Provide an explanation for the subscription extension" isRequired tooltip={'filler'}/>}
                >
                    <Input.TextArea
                        className="explain-intended"
                        size="large"
                        style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px'}}
                        disabled={readOnly}
                        placeholder='Type here'
                    />
                </Form.Item> 
                <Form.Item
                    name="currentProgress"
                    required
                    rules={formInputRules.currentProgress}
                    label= {<CustomFormElementTitle title="Detail accomplishments achieved during the current use of the data" isRequired tooltip={'filler'}/>}
                >
                    <Input.TextArea
                        className="explain-intended"
                        size="large"
                        style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px'}}
                        disabled={readOnly}
                        placeholder='Type here'  
                    />
                </Form.Item>
                <Form.Item
                    name="additionalTimeRisks"
                    required
                    rules={formInputRules.additionalTimeRisks}
                    label= {<CustomFormElementTitle title="Outline risks in the additional time requested" isRequired tooltip={'filler'}/>}
                >
                    <Input.TextArea
                        className="explain-intended"
                        size="large"
                        style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px'}}
                        disabled={readOnly}
                        placeholder='Type here'
                    />
                </Form.Item> 
            </Form>
        </div>
    );
};
const UpgradeDetailsSection = ({readOnly, rootTaskGroupUrn}) => {
    const { rawData, updateRootField, updateBundle } = useBundledSubscriptionContext();
    const [form] = Form.useForm();
    const editors = {
        chosenUpgradeProductVersion: useFieldEditor('chosenUpgradeProductVersion'),
        needToUpgradeProduct: useFieldEditor('needToUpgradeProduct'),
        extendAccessTimeline: useFieldEditor('extendAccessTimeline'),
        extensionProducts: useFieldEditor('extensionProducts'),
        extensionExplanation: useFieldEditor('extensionExplanation'),
        currentProgress: useFieldEditor('currentProgress'),
        additionalTimeRisks: useFieldEditor('additionalTimeRisks'),
    };

    // get all uniqueIds of the data products in the bundled subscription
    const uniqueDataProductIds = new Set<string>();
    rawData?.info?.associatedSubscriptions?.forEach((result) => {
        const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
        if (product && product.properties?.uniqueId ) {
            uniqueDataProductIds.add(product.properties?.uniqueId || '');
        }
    })
    
    // call the GraphQL query to get the product details for the latest versions of each unique data product ids
    const orFilters = [
        {
            and: [
                {
                    field: 'latestVersion',
                    values: ['true'],
                },
                {
                    field: 'productStatus',
                    values: [ProductStatus.Published],
                },
                {
                    field: 'uniqueId',
                    values: uniqueDataProductIds ? Array.from(uniqueDataProductIds) : [],
                }
            ],
        },
    ];

    const { data: dataProductList } = useGetSearchDataProductsWithRelationshipsQuery({
        variables: {
            input: {
                    types: [EntityType.DataProduct],
                    query: `${'*'}`,
                    orFilters,
                    start: 0,
                    count: 10,
                },
            },
        });

    // Get the latestProductVersion along with modality and instance details
    const latestProductVersionMap = {}
    dataProductList?.searchAcrossEntities?.searchResults?.forEach((result) => {
        result?.entity?.modalities?.modalities?.forEach((modality) => {
            const instanceId = modality?.platformInstance?.urn || modality?.platformInsance?.instanceId || null;
            const uniqueId = result?.entity?.properties?.uniqueId || '';
            const modalityKey = `${uniqueId} - ${instanceId}`;

            latestProductVersionMap[modalityKey] = {
                productVersion: result?.entity?.properties?.productVersion || '',
                name: result?.entity?.properties?.productName || '',
                instance: instanceId,
                urn: result?.entity?.urn || '',
            };
        });
    });

    useEffect(() => {
        if (editors.extendAccessTimeline.current && editors.extendAccessTimeline.current.valueOf().toString() === 'false') {
            updateBundle({
                'extensionProducts': [],
                'extensionExplanation': '',
                'currentProgress': '',
                'additionalTimeRisks': '',
                'extensionEndDate': null
        });
        }
    }, [editors.extendAccessTimeline.current]);

    const isOngoingLifecycle = rawData?.info?.associatedSubscriptions?.at(0)?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle === 'Ongoing';


    const isUpgradeAutoApproved = (value) => JSON.parse(value).status === SubscriptionUpgradeStatus.AutoApproved;

    const upgradeOptions = formatDataProductsForUpgrade(latestProductVersionMap, rawData?.info?.associatedSubscriptions, rootTaskGroupUrn);

    return <div className="section upgrade-details">
        <SectionHeaderContainer>
                Upgrade Details
        <Divider style={{ marginTop: '4px'}} className="form-divider-small" />
        </SectionHeaderContainer>
        <Form
            form={form}
            layout="vertical"
            fields={[
                { name: 'chosenUpgradeProductVersion', value: editors.chosenUpgradeProductVersion.current },
                { name: 'needToUpgradeProduct', value: editors.needToUpgradeProduct.current },
                { name: 'extendAccessTimeline', value: editors.extendAccessTimeline.current },
            ]}
            onFieldsChange={(fields) => {
                fields.forEach(({ name, value }) => {
                    editors[name as string].updateField(value);
                });
            }}
        >
            <Form.Item
                name="chosenUpgradeProductVersion"
                required
                rules={formInputRules.chosenUpgradeProductVersion}
                label={
                    <CustomFormElementTitle
                        title="Chose the new Data Product version that you want upgraded in your subscription"
                        isRequired
                        tooltip={'filler'}
                    />
                }
            >
                <Select
                    size="large"
                    style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px' }}
                    mode="multiple"
                    value={editors.chosenUpgradeProductVersion.current}
                    options={upgradeOptions}
                    disabled={readOnly}
                    showArrow={true || <img src={SelectIcon} alt="select" />}
                    suffixIcon={<DownOutlined/>}
                    placeholder={'Please Select'}
                    onChange={(selectedValues) => {
                        const staticValues = editors.chosenUpgradeProductVersion.current.filter((value) =>
                            isUpgradeAutoApproved(value)
                        );
                        const updatedValues = [...staticValues, ...selectedValues.filter((value) => !isUpgradeAutoApproved(value))];
                        updateRootField('chosenUpgradeProductVersion', updatedValues);
                    }}
                    tagRender={(props) => {
                        const { label, value, onClose } = props;
                        return (
                            <Tag
                                closable={!isUpgradeAutoApproved(value)}
                                onClose={isUpgradeAutoApproved(value) ? undefined : onClose}
                                style={{
                                    whiteSpace: 'nowrap',
                                    color: 'black',
                                    borderRadius: '3px',
                                    height: '34px',
                                    lineHeight: '34px',
                                    backgroundColor: isUpgradeAutoApproved(value) ? '#00000026' : '#F5F5F5'
                                }}
                            >
                                {label}
                            </Tag>
                        );
                    }}
                />
            </Form.Item>
            <Form.Item
                name="needToUpgradeProduct"
                required
                rules={formInputRules.needToUpgradeProduct}
                label= {<CustomFormElementTitle title="Explain the need to access the new version of the Data Product(s)" isRequired tooltip={'filler'}/>}
            >
                <Input.TextArea
                    className="explain-intended"
                    size="large"
                    style={{ width: '720px', border: '1px solid #595959', borderRadius: '4px', fontSize: '14px'}}
                    disabled={readOnly}
                    placeholder='Type here'  
                />
            </Form.Item>
            <Form.Item
                name="extendAccessTimeline"
                label={<CustomFormElementTitle title="Do you want to extend the access timeline?" isRequired />}
                rules={formInputRules.extendAccessTimeline}
                hidden={isOngoingLifecycle}
            >
                <Radio.Group>
                    <Space direction="vertical">
                        <Radio value="true">YES</Radio>
                        <Radio value="false">NO</Radio>
                    </Space>
                </Radio.Group>
            </Form.Item>
            <Form.Item
                required
                hidden={
                    isOngoingLifecycle ||
                    !form.getFieldValue('extendAccessTimeline') ||
                    form.getFieldValue('extendAccessTimeline') === 'false' 
                }
            >
                <ExtensionDetailsSection 
                    readOnly={readOnly}
                    upgradedProducts={editors.chosenUpgradeProductVersion.current}
                />
            </Form.Item>
        </Form>
    </div>;
};

const AdditionalDetailsSection = ({readOnly}) => {

    return (
        <div className="section addition-details">
            <SectionHeaderContainer>
                Addition Details
                <Divider style={{ marginTop: '4px' }} />
            </SectionHeaderContainer>

            <AddDataProductsCustomFormItem />
        </div>
    );
};

const AttachmentsSection = () => {
    const editors = {
        attachments: useFieldEditor('attachments'),
    };
    return (
        <div className="section attachments-details">
            <SectionHeaderContainer>
                Attachments
                <Divider style={{ marginTop: '4px' }} className="form-divider-small" />
            </SectionHeaderContainer>

            <Form.Item name="attachments" label="Upload attachments (optional)">
                <FileSelect originalValue={editors.attachments.original} showInfo />
            </Form.Item>
        </div>
    );
};
