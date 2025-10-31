import { useApolloClient } from '@apollo/client';
import { Form, Image, Input, message } from 'antd';
import { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import { DataProductModality, EntityType } from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { ApplicationPadu } from '../components/ApplicationPadu';
import { AskIdsSelect } from '../components/AskId';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { DatasetSelectModal } from '../components/DatasetSelectModal';
import { DomainSubdomainCascader } from '../components/DomainSubdomainCascader';
import { OwnerSelect } from '../components/Owners';
import { PlatformInstance } from '../components/PlatformInstance';
import { Population } from '../components/population';
import { getFormattedPlatformInstance } from '../shared';
import DataAssetContext, {
    DpObj,
    checkDuplicateDataAsset,
    formInputRules,
    useEditedDataAsset,
    useFieldEditor,
    useOriginalDataAsset,
    validateDataAsset,
} from './DataAssetContext';
import './DataAssetRegistrationPage.less';
import DataProductTable from './DataProductTable';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

type DataAssetMainInformationProps = {
    allowEdit?: boolean;
    onNextClick?: () => any;
    handleCancel?: () => any | undefined;
    origin?: string;
};

export type DataProductRec = {
    type: EntityType;
    urn: string;
    name: string;
    modalities?: DataProductModality[];
};

export const DataAssetMainInformation = ({
    allowEdit,
    onNextClick,
    handleCancel,
    origin,
}: DataAssetMainInformationProps): JSX.Element => {
    const [form] = Form.useForm();
    const client = useApolloClient();
    const editors = {
        name: useFieldEditor('name'),
        appID: useFieldEditor('appID'),
        briefDescription: useFieldEditor('briefDescription'),
        description: useFieldEditor('description'),
        domainSubDomains: useFieldEditor('domainSubDomains'),
        padu: useFieldEditor('padu'),
        dataProducts: useFieldEditor('dataProducts'),
        platformInstance: useFieldEditor('platformInstance'),
        tags: useFieldEditor('tags'),
        deIdentificationQ: useFieldEditor('deIdentificationQ'),
        aggregationQ: useFieldEditor('aggregationQ'),
        researchQ: useFieldEditor('researchQ'),
        hasOffshore: useFieldEditor('hasOffshore'),
        hasExternalAccess: useFieldEditor('hasExternalAccess'),
        businessSteward: useFieldEditor('businessSteward'),
        technicalOwner: useFieldEditor('technicalOwner'),
        technicalSteward: useFieldEditor('technicalSteward'),
        population: useFieldEditor('population'),
        profileLinks: useFieldEditor('profileLinks'),
    };
    const { raw, changeTab } = useContext(DataAssetContext);
    const modifiedDataAsset = useEditedDataAsset();
    const originalDataAsset = useOriginalDataAsset();
    const [modalities, setModalities] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);

    const BRIEF_DESCRIPTION_MAX_LENGTH = 400;

    const onSubmit = async () => {
        let bDuplicateName = false;
        if (modifiedDataAsset?.name?.trim().toLowerCase() !== originalDataAsset?.name?.trim().toLowerCase()) {
            bDuplicateName = await checkDuplicateDataAsset(client, modifiedDataAsset?.name?.trim()).then(
                (result) => result,
            );
        }
        const errors = validateDataAsset(modifiedDataAsset, 0, bDuplicateName);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }

        onNextClick?.();
        if (origin === 'mainInformation') {
            changeTab('documentation');
        }
    };

    const productsToExclude = raw?.proposedDataProducts?.updates?.map((product) => product?.dataProduct?.urn);
    const extraCustomFilters = [{ field: 'urn', values: productsToExclude, condition: 'EQUAL', negated: true }];

    const dataAssetNameRules = {
        name: [
            ...formInputRules.name,
            {
                validator: (_, value) =>
                    value?.toString().toLowerCase().trim() !== originalDataAsset?.name?.toString().toLowerCase().trim()
                        ? checkDuplicateDataAsset(client, value?.trim()).then((result) => {
                              return result === true
                                  ? Promise.reject(new Error('Data Asset Name must be unique'))
                                  : Promise.resolve();
                          })
                        : Promise.resolve(),
            },
        ],
    };
    const handleInputLimit = (e) => {
        const isBackspace = e.key === 'Backspace';
        if (editors.briefDescription.current.length > BRIEF_DESCRIPTION_MAX_LENGTH && !isBackspace) {
            e.preventDefault();
        }
    };

    const [modalVisible, setModalVisible] = useState(false);
    editors.dataProducts.updateField(products);

    const getModalities = () => {
        const modalities: string[] = [];
        originalDataAsset?.dataProducts?.forEach((product) => {
            const productObj: DpObj = JSON.parse(product);
            productObj?.modalities?.forEach((modality) => {
                const newModality = JSON.stringify({
                    platformUrn: modality.platform ? modality.platform.urn : modality.platformUrn,
                    platformInstanceUrn: modality.platformInstance
                        ? modality.platformInstance.urn
                        : modality.platformInstanceUrn,
                    name: getFormattedPlatformInstance(modality.platformInstance),
                });
                if (modalities && !modalities?.includes(newModality)) {
                    modalities.push(newModality);
                }
            });
        });
        return modalities;
    };

    useEffect(() => {
        setProducts(originalDataAsset?.dataProducts || []);
        setModalities(getModalities() || []);
    }, [originalDataAsset, originalDataAsset?.dataProducts]);

    return (
        <>
            <div>
                <Form
                    form={form}
                    layout="vertical"
                    fields={[
                        { name: 'name', value: editors.name.current },
                        { name: 'briefDescription', value: editors.briefDescription.current },
                        { name: 'appID', value: editors.appID.current },
                        { name: 'domainSubDomains', value: editors.domainSubDomains.current },
                        { name: 'dataProducts', value: editors.dataProducts.current },
                        { name: 'platformInstance', value: editors.platformInstance.current },
                        { name: 'padu', value: editors.padu.current },
                        { name: 'population', value: editors.population.current },
                        { name: 'businessSteward', value: editors.businessSteward.current },
                        { name: 'technicalOwner', value: editors.technicalOwner.current },
                        { name: 'technicalSteward', value: editors.technicalSteward.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            editors[name as string].updateField(value);
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div className="AssetAdditionalFields">
                        <Form.Item
                            name="appID"
                            label={
                                <CustomFormElementTitle
                                    title="Application ID"
                                    tooltip="Primary Aide/Ask id associated to the Data Asset."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.appID}
                        >
                            <AskIdsSelect disabled={!allowEdit} multiSelect className="multi-select-dropdown-large" />
                        </Form.Item>
                        <Form.Item
                            name="name"
                            label={
                                <CustomFormElementTitle
                                    title="Asset Name"
                                    tooltip="A unique identifier for the Data Asset."
                                    isRequired
                                />
                            }
                            required
                            rules={dataAssetNameRules.name}
                        >
                            <Input size="large" className="entity-name-input" disabled={!allowEdit} />
                        </Form.Item>
                        <Form.Item
                            name="briefDescription"
                            label={
                                <CustomFormElementTitle
                                    title="Brief asset description"
                                    tooltip="Provide a summarized description of your Data Asset."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.briefDescription}
                        >
                            <Input.TextArea
                                className="brief-description"
                                onKeyDown={handleInputLimit}
                                maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                showCount
                                disabled={!allowEdit}
                            />
                        </Form.Item>
                        <Form.Item
                            name="domainSubDomains"
                            label={
                                <CustomFormElementTitle
                                    title="Domains & subdomains"
                                    tooltip="Select all Data Domain/s and associated Data Sub-Domain/s that apply to the given Data Asset."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.domainSubDomains}
                        >
                            <DomainSubdomainCascader className="multi-select-dropdown-large" disabled={!allowEdit} />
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
                        <Form.Item
                            name="dataProducts"
                            label={
                                <CustomFormElementTitle
                                    title="Data Products"
                                    tooltip="Select all the data product/s associated with the data asset. Skip this section if your Data Asset
                                    does not currently have any registered data products in the Data Catalog."
                                    optional
                                />
                            }
                        >
                            <DatasetSelectModal
                                disabled={!allowEdit}
                                isPublished={false}
                                isAssetType
                                selectedDataSets={editors.dataProducts.current}
                                value=""
                                setModalVisible={setModalVisible}
                                isProductVersionEnabled={false}
                                modalVisible={modalVisible}
                                extraCustomFilters={extraCustomFilters}
                                onSelectionUpdate={(newProduct: string[]) => {
                                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                                    // @ts-ignore
                                    const allModalities = [...editors.platformInstance.current];
                                    newProduct.forEach((selectedProduct) => {
                                        const product: DpObj = JSON.parse(selectedProduct);
                                        product?.modalities?.forEach((modality) => {
                                            const newModality = JSON.stringify({
                                                platformUrn: modality.platform
                                                    ? modality.platform.urn
                                                    : modality.platformUrn,
                                                platformInstanceUrn: modality.platformInstance
                                                    ? modality.platformInstance.urn
                                                    : modality.platformInstanceUrn,
                                                name: getFormattedPlatformInstance(modality.platformInstance),
                                            });
                                            if (!allModalities.includes(newModality)) {
                                                allModalities.push(newModality);
                                            }
                                        });
                                    });
                                    setModalities([...allModalities]);
                                    editors.platformInstance.updateField(allModalities);
                                    setProducts([...newProduct]);
                                }}
                            />

                            <Form.Item name="dataProducts" label={<></>} style={{ marginTop: '-65px' }} />
                            <DataProductTable
                                tableRecords={editors.dataProducts.current || []}
                                products={products}
                                modalities={modalities}
                                setProducts={setProducts}
                                setModalities={setModalities}
                            />
                        </Form.Item>
                        <Form.Item
                            name="platformInstance"
                            label={
                                <CustomFormElementTitle
                                    title="Platform & instance"
                                    tooltip="Select the platform(s) the Data Asset currently resides on."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.platformInstance}
                        >
                            <PlatformInstance
                                className="multi-select-dropdown-large"
                                placeholder="Select platform instance"
                                disabled={!allowEdit}
                            />
                        </Form.Item>
                        <Form.Item
                            name="padu"
                            label={
                                <CustomFormElementTitle
                                    title="PADU"
                                    tooltip='<p>Lists the Business capability PADU Rating for the given Data Asset.
                                    PADU rating selected should align with rating on
                                    <a href="https://techops.uhg.com" target="_blank" style="color: #1890ff;">https://techops.uhg.com.</a></p>'
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.padu}
                        >
                            <ApplicationPadu placeholder="Select PADU" disabled={!allowEdit} />
                        </Form.Item>
                        <Form.Item
                            name="population"
                            label={
                                <CustomFormElementTitle
                                    title="Population"
                                    tooltip="Identifiers of the business area/s associated with the Data (M&R members, non-UHC members, etc.).
                                    *Denotes sensitive conditions."
                                    optional
                                />
                            }
                        >
                            <Population disabled={!allowEdit} className="multi-select-dropdown-small" />
                        </Form.Item>

                        <Form.Item
                            name="businessSteward"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Business Owner"
                                    tooltip="Manages data governance & stewardship activities within the LOB in partnership with business
                                    leadership and the Office of the CIO (or delegate)."
                                    isRequired
                                />
                            }
                            rules={formInputRules.businessSteward}
                        >
                            <OwnerSelect
                                ownersMode="multiple"
                                disabled={!allowEdit}
                                originalValue={editors.businessSteward.original}
                                excludeCorpGroups
                                className="multi-select-dropdown-small"
                            />
                        </Form.Item>
                        <Form.Item
                            name="technicalOwner"
                            label={
                                <CustomFormElementTitle
                                    title="Technical Owner"
                                    tooltip="Responsible for logical, or business related,aspects of the asset. Includes making decisions about the asset, 
                                    obligations related to its use, and governance accountability. Examples are principal stakeholders or domain 
                                    experts associated with the asset."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.technicalOwner}
                        >
                            <OwnerSelect
                                ownersMode="multiple"
                                disabled={!allowEdit}
                                originalValue={editors.technicalOwner.original}
                                excludeCorpGroups
                                className="multi-select-dropdown-small"
                            />
                        </Form.Item>

                        <Form.Item
                            name="technicalSteward"
                            label={
                                <CustomFormElementTitle
                                    title="Technical Steward"
                                    tooltip="Manages the operation of data systems, assets, applications, and the IT aspects of data governance."
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.technicalSteward}
                        >
                            <OwnerSelect
                                ownersMode="multiple"
                                disabled={!allowEdit}
                                originalValue={editors.technicalSteward.original}
                                excludeCorpGroups
                                className="multi-select-dropdown-small"
                            />
                        </Form.Item>
                    </div>
                    <div className="button-section-bottom">
                        {origin && origin === 'mainInformation' && (
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                onClick={onSubmit}
                                style={{ float: 'right' }}
                                id="register-data-asset-main-information-continue"
                            >
                                Continue
                            </NewStyledButton>
                        )}

                        {origin && origin === 'asset-summary' && (
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                id="register-data-asset-main-information-submit"
                            >
                                Submit Changes
                            </NewStyledButton>
                        )}
                    </div>
                </Form>
            </div>
        </>
    );
};
