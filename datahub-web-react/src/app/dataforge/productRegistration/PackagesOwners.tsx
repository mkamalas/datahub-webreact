import { Col, Divider, Form, Radio, Row, Space, message } from 'antd';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { DataAsset, DataAssetProperties, DataAssetStatus, EntityType, GlossaryTerm } from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { AskIdsSelect } from '../components/AskId';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { DomainSubdomainCascader } from '../components/DomainSubdomainCascader';
import { HCPPackages } from '../components/HCPPackagesDropdown';
import { HCPSubPackages } from '../components/HCPSubPackagesDropdown';
import { LineOfBusiness } from '../components/LineOfBusiness';
import { OwnerSelect } from '../components/Owners';
import { Population } from '../components/population';
import DataProductContext, {
    formInputRules,
    useEditedDataProduct,
    useFieldEditor,
    useOriginalDataProduct,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import toolTips from './ProductTooltips.json';
import { DatasetSelectModal } from '../components/DatasetSelectModal';
import { getFormattedPlatformInstance } from '../shared';
import DataAssetTable from './DataAssetTable';

type PackagesOwnersProps = {
    urn: string;
    allowEdit: boolean;
    isPublished: boolean;
    isProductVersionEnabled: boolean;
    datasetUrn: string;
    onNextClick: () => any;
    onBackClick?: () => any;
    origin: string;
    handleCancel: () => any | undefined;
};

export type DataAssetRec = {
    urn: any;
    displayName: string;
    associationStatus: string | undefined;
};

export const PackagesOwners = ({
    urn,
    isPublished,
    isProductVersionEnabled,
    allowEdit,
    onNextClick,
    onBackClick,
    origin,
    handleCancel,
}: PackagesOwnersProps): JSX.Element => {
    const [form] = Form.useForm();
    const [subPackages, setSubPackages] = useState([] as GlossaryTerm[]);
    const tooltips = JSON.parse(JSON.stringify(toolTips));
    const editors = {
        name: useFieldEditor('name'),
        description: useFieldEditor('description'),
        hcpPackage: useFieldEditor('hcpPackage'),
        subpackage: useFieldEditor('subpackage'),
        domainSubDomains: useFieldEditor('domainSubDomains'),
        datasets: useFieldEditor('datasets'),
        dataAssets: useFieldEditor('dataAssets'),
        isUAISCompatible: useFieldEditor('isUAISCompatible'),
        owners: useFieldEditor('owners'),
        lob: useFieldEditor('lob'),
        population: useFieldEditor('population'),
        appID: useFieldEditor('appID'),
        technicalOwner: useFieldEditor('technicalOwner'),
        technicalSteward: useFieldEditor('technicalSteward'),
        businessSteward: useFieldEditor('businessSteward'),
        deIdentificationQ: useFieldEditor('deIdentificationQ'),
        aggregationQ: useFieldEditor('aggregationQ'),
        researchQ: useFieldEditor('researchQ'),
    };
    const { updateDataset, changeTab } = useContext(DataProductContext);
    const originalDataProduct = useOriginalDataProduct();
    const [modalVisible, setModalVisible] = useState(false);

    const modifiedProduct = useEditedDataProduct();
    const onSubmit = async () => {
        const errors = validateDataProduct(modifiedProduct, 1);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        onNextClick?.();
        if (origin === 'registration') {
            changeTab('TagClassification');
        }
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: 'Package.*',
                start: 0,
                count: 10000,
            },
        },
    });


    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching HCP Subpackages: ${error.message}`, 5);
        }

        let newSubPackages: GlossaryTerm[] = [];
        if (!loading && data?.search && !error) {
            newSubPackages = data.search.searchResults?.map((r) => r.entity as GlossaryTerm);
            newSubPackages.sort((a, b) => a?.hierarchicalName.localeCompare(b?.hierarchicalName));
        }
        setSubPackages(newSubPackages);
    }, [data, loading, error]);
    const checkIfOriginIsApprovalFieldEdit = origin.includes('-approvals');
    return (
        <>
            <div>
                <Form
                    form={form}
                    layout="vertical"
                    fields={[
                        { name: 'hcpPackage', value: editors.hcpPackage.current },
                        { name: 'subpackage', value: editors.subpackage.current },
                        { name: 'domainSubDomains', value: editors.domainSubDomains.current },
                        { name: 'dataAssets', value: editors.dataAssets.current },
                        { name: 'isUAISCompatible', value: editors.isUAISCompatible.current },
                        { name: 'lob', value: editors.lob.current },
                        { name: 'population', value: editors.population.current },
                        { name: 'appID', value: editors.appID.current },
                        { name: 'technicalOwner', value: editors.technicalOwner.current },
                        { name: 'technicalSteward', value: editors.technicalSteward.current },
                        { name: 'businessSteward', value: editors.businessSteward.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            if (name[0] === 'hcpPackage' && value !== editors.hcpPackage.current) {
                                updateDataset({
                                    hcpPackage: value,
                                    subpackage: undefined,
                                });
                            } else {
                                editors[name as string].updateField(value);
                            }
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div className="AdditionalFields">
                    <div
                            style={{
                                display: 'flex',
                                gap: '20px',
                                justifyContent: 'left',
                                alignItems: 'center',
                                width: '810px',
                                marginBottom: '30px',
                            }}
                        ></div>
                    {(origin === 'registration' || (origin === 'dataAssetAssociation-approvals')) && (
                        <Form.Item
                            name="dataAssets"
                            label={
                                <CustomFormElementTitle
                                    title="Data Assets association"
                                    tooltip="Choose the data asset you want your data product to be associated with. Approval from the selected data asset owner will be required before the association is finalized."
                                    optional
                                />
                            }
                            required
                            style={{ width: '100%' }}
                        >
                            <DatasetSelectModal
                                disabled={!allowEdit}
                                isPublished={false}
                                isProductType
                                selectedDataSets={editors.dataAssets.current}
                                value=""
                                setModalVisible={setModalVisible}
                                isProductVersionEnabled={false}
                                modalVisible={modalVisible}
                                onSelectionUpdate={(newAsset: string[]) => {
                                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                                    // @ts-ignore
                                    editors.dataAssets.updateField(newAsset.map((asset) => {
                                        const assetObj = JSON.parse(asset);
                                        return JSON.stringify({
                                            urn: assetObj?.urn,
                                            displayName: assetObj?.displayName,
                                            associationStatus: editors.dataAssets.original
                                                                ?.filter((originalAsset) => {
                                                                    const originalAssetObj = JSON.parse(originalAsset);
                                                                    return originalAssetObj.urn === assetObj?.urn
                                                                })
                                                                ?.map((originalAsset) => {
                                                                    const originalAssetObj = JSON.parse(originalAsset);
                                                                    return originalAssetObj?.associationStatus
                                                                })
                                                                ?.at(0) || DataAssetStatus.PendingApproval,
                                        })
                                    }));
                                    form.setFields([
                                        {
                                            name: 'dataAssets',
                                            errors: [''],
                                        },
                                    ]);
                                    
                                }}
                            />
                            <DataAssetTable
                                tableRecords={editors.dataAssets.current || []}
                                reviewPage={false}
                                showDeleteButton={true}
                            />
                        </Form.Item>
                    )}
                    {(origin === 'registration' && <Divider className="form-divider" /> )}
                    {(origin === 'registration' || (origin === 'domainSubDomains-approvals')) && (
                        <>                 
                            <Form.Item
                                name="domainSubDomains"
                                label={
                                    <CustomFormElementTitle
                                        title="Domains & subdomains"
                                        tooltip="Select all Data Domain/s and associated Data Sub-Domain/s that apply to the given Data Product."
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.domainSubDomains}
                            >
                            <DomainSubdomainCascader
                                className="multi-select-dropdown-large"
                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)} />
                            </Form.Item>
                            <p className="form-item-extra-label">
                                You can find the definitions of domains/subdomains
                                <a className="hyperlink" href="/domains" target="_blank">
                                    &nbsp;here.
                                </a>
                                <br />
                                Your feedback or questions on Data Domains should be submitted
                                <a
                                    className="hyperlink"
                                    href="https://forms.office.com/pages/responsepage.aspx?id=yvoF2yrInUu5xQ9ktnVUIUhUyi59vqhIob37bxHt3ZJUQUhEWUNURUlJOFBWRzdITTcwR09MNDFOTy4u"
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    &nbsp;here.
                                </a>
                            </p>
                            <br />
                        </>
                    )}
                    {(origin === 'registration' && <Divider className="form-divider" /> )}
                    {(origin === 'registration' || (origin === 'packageSubpackage-approvals')) && (
                        <>
                            <br />
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '20px',
                                    justifyContent: 'left',
                                    alignItems: 'center',
                                    width: '810px',
                                    marginBottom: '30px',
                                }}
                            >
                                <Form.Item
                                    name="hcpPackage"
                                    label={
                                        <CustomFormElementTitle
                                            title="HCP package"
                                            tooltip={<div>HCP package associated with this data product</div>}
                                            optional
                                        />
                                    }
                                    required
                                    style={{ width: '50%' }}
                                >
                                    <HCPPackages readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)} />
                                </Form.Item>

                                <Form.Item
                                    name="subpackage"
                                    label={
                                        <CustomFormElementTitle
                                            title="HCP subpackage"
                                            tooltip={<div>HCP subpackage associated with this data product</div>}
                                            optional
                                        />
                                    }
                                    required
                                    style={{ width: '50%' }}
                                >
                                    <HCPSubPackages
                                        subPackages={subPackages}
                                        hcpPackage={editors.hcpPackage.current}
                                        readOnly={editors.hcpPackage.current ? !allowEdit : true}
                                    />
                                </Form.Item>
                            </div>
                            </>
                        )}

                    {(origin === 'registration' && <Divider className="form-divider" /> )}
                    {(origin === 'registration' || (origin === 'isUAISCompatible-approvals')) && (
                        <div style={{ marginTop: '30px' }}>
                            <Form.Item
                                name="isUAISCompatible"
                                label={
                                    <CustomFormElementTitle
                                        title="Is this Data Product compatible with United AI Studio (UAIS)?"
                                        tooltip={
                                            <div>
                                                The Data Catalog interfaces with UAIS to display data products that
                                                contain AI/ML relevant data. This feature allows UAIS users to add data
                                                products to a project and query data using the UAIS Data SDK powered by{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href="https://docs.hcp.uhg.com/united-query-interface/overview"
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    UQI
                                                </a>{' '}
                                                . If your data product contains AL/ML relevant data and is on
                                                Databricks, Snowflake, BDPaaS (MapR) or Teradata, then you are
                                                encouraged to answer 'yes'. This will associate the 'UAIS compatible'
                                                tag to your data product. If your data product does not contain AL/ML
                                                relevant data or is not on one of the mentioned data platforms, you
                                                should answer 'no'. This will associate a tag 'Not UAIS compatible' tag
                                                to your data product.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                rules={formInputRules.UAISCompatible}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        </div> 
                    )}
                    {(origin === 'registration' && <Divider className="form-divider" /> )}
                    {(origin === 'registration' || (origin === 'technicalOwner-approvals')) && (
                        <div style={{ marginTop: '30px', marginBottom: '50px' }}>
                            <Form.Item
                                name="technicalOwner"
                                label={
                                    <CustomFormElementTitle
                                        title="Technical owner"
                                        tooltip={
                                            <div>{tooltips.product_form.package_and_owners.technicalOwner_tt}</div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.technicalOwner}
                            >
                                <OwnerSelect
                                    ownersMode="multiple"
                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    originalValue={editors.technicalOwner.original}
                                    excludeCorpGroups
                                />
                            </Form.Item>

                            <Form.Item
                                name="technicalSteward"
                                label={
                                    <CustomFormElementTitle
                                        title="Technical steward"
                                        tooltip={
                                            <div>{tooltips.product_form.package_and_owners.technicalSteward_tt}</div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.technicalSteward}
                            >
                                <OwnerSelect
                                    ownersMode="multiple"
                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    originalValue={editors.technicalSteward.original}
                                    excludeCorpGroups
                                />
                            </Form.Item>

                            <Form.Item
                                name="businessSteward"
                                required
                                label={
                                    <CustomFormElementTitle
                                        title="Business Owner"
                                        tooltip={
                                            <div>{tooltips.product_form.package_and_owners.businessSteward_tt}</div>
                                        }
                                        isRequired
                                    />
                                }
                                rules={formInputRules.businessSteward}
                            >
                                <OwnerSelect
                                    ownersMode="multiple"
                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    originalValue={editors.businessSteward.original}
                                    excludeCorpGroups
                                />
                            </Form.Item>
                        </div>
                    )}
                    {(origin === 'registration' && <Divider className="form-divider" /> )}
                        <div style={{ marginTop: '30px' }}>
                        {(origin === 'registration' || (origin === 'lob-approvals')) && (
                            <Form.Item
                                name="lob"
                                className="lobForm"
                                required
                                rules={formInputRules.lineofBusiness}
                                label={
                                    <CustomFormElementTitle
                                        title="Line of business"
                                        tooltip={<div>Line of business owning this data product</div>}
                                        isRequired
                                    />
                                }
                            >
                                <LineOfBusiness
                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    placeholder="Please select"
                                    isObjectField
                                />
                            </Form.Item>
                        )}
                        {(origin === 'registration' || (origin === 'appID-approvals')) && (
                            <Form.Item
                                name="appID"
                                className="askIdForm"
                                required
                                rules={formInputRules.appID}
                                label={
                                    <CustomFormElementTitle
                                        title="Application ID"
                                        tooltip={<div>AIDE application identifier and data product owner name</div>}
                                        isRequired
                                    />
                                }
                            >
                                <AskIdsSelect
                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    originalValue={editors.appID.original}
                                />
                            </Form.Item>
                        )}
                        {(origin === 'registration' || (origin === 'population-approvals')) && (
                            <Form.Item
                                name="population"
                                required
                                label={
                                    <CustomFormElementTitle
                                        title="Population"
                                        tooltip={<div>{tooltips.product_form.package_and_owners.population_tt}</div>}
                                        isRequired
                                    />
                                }
                                rules={formInputRules.population}
                            >
                                <Population disabled={!allowEdit || (isPublished && !isProductVersionEnabled)} />
                            </Form.Item>
                        )}
                        </div>
                    </div>

                    {allowEdit && (
                        <div>
                            <Row
                                style={{
                                    justifyContent: 'space-between',
                                    marginTop: '50px',
                                    marginBottom: '100px',
                                    width: '810px',
                                }}
                            >
                                <Col span={8}>
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary={false}
                                            baseColor="#0066F5"
                                            onClick={onBackClick}
                                            id="register-product-package-owners-back"
                                        >
                                            Back
                                        </NewStyledButton>
                                    )}
                                </Col>
                                <Col
                                    offset={8}
                                    span={8}
                                    className="ContinueBtn"
                                    style={{ display: 'flex', justifyContent: 'end' }}
                                >
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary
                                            baseColor="#0066F5"
                                            type="primary"
                                            htmlType="submit"
                                            id="register-product-package-owners-continue"
                                        >
                                            Continue
                                        </NewStyledButton>
                                    )}
                                </Col>
                            </Row>
                        </div>
                    )}
                </Form>
            </div>
        </>
    );
};
