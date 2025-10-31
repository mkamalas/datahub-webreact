import { useApolloClient } from '@apollo/client';
import { Col, Form, Image, Input, Modal, Row, Switch, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import styled from 'styled-components/macro';
import ErrorIcon from '../../../images/Icon.png';
import VisibilityOff from '../../../images/VisibilityOff.svg';
import VisibilityOn from '../../../images/VisibilityOn.svg';
import { ProductAccess } from '../../../types.generated';
import { Editor } from '../../entity/shared/tabs/Documentation/components/editor/Editor';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import DataProductContext, {
    checkDuplicateProduct,
    formInputRules,
    useEditedDataProduct,
    useFieldEditor,
    useOriginalDataProduct,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import toolTips from './ProductTooltips.json';
import { CustomFormEditor } from '../../shared/CustomFormEditor';
import { EditorContainer } from '../dataUsageRights/IntendedUse';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

type ProductFormProps = {
    isPublished: boolean;
    isProductVersionEnabled: boolean;
    allowEdit: boolean;
    showDocumentationOnly: boolean;
    onNextClick: () => any;
    origin: string;
    handleCancel: () => any | undefined;
    handleSubmit: (md: string) => any | undefined;
};

export const ProductForm = ({
    isPublished,
    isProductVersionEnabled,
    allowEdit,
    showDocumentationOnly,
    onNextClick,
    origin,
    handleCancel,
    handleSubmit,
}: ProductFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const client = useApolloClient();
    const editors = {
        name: useFieldEditor('name'),
        productAccess: useFieldEditor('productAccess'),
        briefDescription: useFieldEditor('briefDescription'),
        description: useFieldEditor('description'),
        hcpPackage: useFieldEditor('hcpPackage'),
        subpackage: useFieldEditor('subpackage'),
        datasets: useFieldEditor('datasets'),
        tags: useFieldEditor('tags'),
        deIdentificationQ: useFieldEditor('deIdentificationQ'),
        aggregationQ: useFieldEditor('aggregationQ'),
        researchQ: useFieldEditor('researchQ'),
        hasOffshore: useFieldEditor('hasOffshore'),
        hasExternalAccess: useFieldEditor('hasExternalAccess'),
    };
    const { changeTab } = useContext(DataProductContext);
    const modifiedProduct = useEditedDataProduct();
    const originalProduct = useOriginalDataProduct();
    const tooltips = JSON.parse(JSON.stringify(toolTips));

    const { urn } = useParams<{ urn: string }>();
    const isNewProduct = urn === 'new' || false;

    const datasetOwnerError = modifiedProduct?.datasets?.filter((ds) => !!JSON.parse(ds)?.ownerError) || [];
    const isDatasetOwnerError = datasetOwnerError.length > 0;
    const onSubmit = async () => {
        let bDuplicateName = false;
        if (modifiedProduct?.name?.trim().toLowerCase() !== originalProduct?.name?.trim().toLowerCase()) {
            bDuplicateName = await checkDuplicateProduct(client, modifiedProduct?.name?.trim()).then(
                (result) => result,
            );
        }
        const errors = validateDataProduct(modifiedProduct, 1, bDuplicateName);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        onNextClick?.(); // enable tab
        if (origin === 'registration') {
            changeTab('dataAndUse');
        }
    };

    const productNameRules = {
        name: [
            ...formInputRules.name,
            {
                validator: (_, value) =>
                    value?.toString().toLowerCase().trim() !== originalProduct?.name?.toString().toLowerCase().trim()
                        ? checkDuplicateProduct(client, value?.trim()).then((result) => {
                              return result === true
                                  ? Promise.reject(new Error('Product Name must be unique'))
                                  : Promise.resolve();
                          })
                        : Promise.resolve(),
            },
        ],
    };
    const handleInputLimit = (e) => {
        const isBackspace = e.key === 'Backspace';
        if (editors.briefDescription.current.length > 400 && !isBackspace) {
            e.preventDefault();
        }
    };
    const onPublicMode = !!(
        modifiedProduct?.productAccess === 'true' || modifiedProduct?.productAccess === ProductAccess.Public
    );

    useEffect(() => {
        setIsChecked(onPublicMode);
    }, [onPublicMode]);

    const [isChecked, setIsChecked] = useState(onPublicMode);
    const [modalVisible, setModalVisible] = useState(false);

    const handleProductAccessChange = (value) => {
        if (!value && modifiedProduct?.hasActiveSubscriptions === 'true') {
            setModalVisible(true);
        } else {
            setIsChecked(value);
            editors.productAccess.updateField(value ? ProductAccess.Public : ProductAccess.Private);
        }
    };
    const handleEditorChange = (editedDescription: string) => {
        editors.description.updateField(editedDescription);
    };

    function getModalContent(modalTitle: string): JSX.Element {
        let paragraph1 = '';
        let listItem1 = '';
        let listItem2 = '';
        let paragraph2 = '';

        switch (modalTitle) {
            case 'Overview':
                paragraph1 =
                    'Provide a comprehensive and detailed description of this data product to help consumers assess whether it is suitable for their needs';
                break;
            case 'Business Value Proposition / Justification':
                paragraph1 = 'Summarize the business benefits and values this data product offers to consumers';
                break;
            case 'Current Business Use Cases':
                paragraph1 =
                    'Share specific examples of the business results that have been achieved through the utilization of this data product';
                break;
            case 'Architecture':
                paragraph1 =
                    "Provide architecture documentation that offers consumers insights into the data's flow, reliability, integration support, troubleshooting guidance, and future development plans.";
                break;
            case 'Source System of Record':
                paragraph1 = 'Provide the data source(s) that populate the given data within this data product';
                break;
            case 'Access Guide':
                paragraph1 =
                    '• Document the process consumers must follow to access the data once their subscription is approved.\n' +
                    '• Include any prerequisites or training requirements that need to be completed before access can be granted.\n' +
                    '• Access to the data may be automatically provisioned upon subscription approval if the platform has integrated with Data Catalog facilitated provisioning.\n' +
                    '• Explain the data segmentation of the data within this data product; include the available fine-grain access (FGA) roles and outline the steps that consumers can follow to request these roles.';
                break;
            case 'Data Freshness':
                paragraph1 =
                    'Document the refresh schedule (e.g., daily, monthly) and data latency (e.g., real-time, historical) of the data contained in this data product';
                break;
            case 'Support Process / Feedback':
                paragraph1 =
                    'Provide details on how consumers can seek resolution for data issues or questions, provide feedback on data quality, request customized data requirements, and collaborate with the team to share learnings and new knowledge.';
                break;
            case 'Useful Links':
                paragraph1 = 'Provide any additional links that would be of value to data consumers';
                break;
            case 'Additional Documentation':
                paragraph1 =
                    'Use this section to include documentation that would provide consumers with a comprehensive understanding of this data product, covering details not already captured in the other sections';
                break;
            default:
                break;
        }

        return (
            <div
                style={{
                    fontFamily: 'Enterprise Sans VF',
                    fontSize: '14px',
                    fontWeight: 400,
                    lineHeight: '22px',
                    textAlign: 'left',
                }}
            >
                <p>{paragraph1}</p>
                {listItem1 && (
                    <ul style={{ listStyleType: 'disc', paddingLeft: 20 }}>
                        <li>{listItem1}</li>
                        <li>{listItem2}</li>
                    </ul>
                )}
                <p>{paragraph2}</p>
            </div>
        );
    }

    const item = origin.replace('-approvals', '')
    const documentationItemsList = ["Overview", "Justification", "BusinessUseCase", "Architecture", "SourceSystemRecord", "AccessGuide", "DataFreshness", "SupportProcessFeedback", "UsefulLinks", "AdditionalDocumentation"];
    const isDocumentationItem = (origin.replace('-approvals', '')) && documentationItemsList.includes(item);

    const itemProps = () => {
        const isOriginRegistration = origin === 'registration';
        const items: { title: string; content: JSX.Element; isRequired: boolean; }[] = []; // Initialize items as an empty array
        if (item === 'Overview' || isOriginRegistration) {
            items.push({
                title: 'Overview',
                content: getModalContent('Overview'),
                isRequired: true,
            });
        } if (item === 'Justification' || isOriginRegistration) {
            items.push({
                title: 'Business Value Proposition / Justification',
                content: getModalContent(
                    'Business Value Proposition / Justification',
                ),
                isRequired: true,
            });
        } if (item === 'BusinessUseCase' || isOriginRegistration) {
            items.push({
                title: 'Current Business Use cases',
                content: getModalContent('Current Business Use Cases'),
                isRequired: false,
            })
        } if (item === 'Architecture' || isOriginRegistration) {
            items.push({
                title: 'Architecture',
                content: getModalContent('Architecture'),
                isRequired: false,
            })
        } if (item === 'SourceSystemRecord' || isOriginRegistration) {
            items.push({
                title: 'Source System of Record',
                content: getModalContent('Source System of Record'),
                isRequired: true,
            })
        } if (item === 'AccessGuide' || isOriginRegistration) {
            items.push({
                title: 'Access Guide',
                content: getModalContent('Access Guide'),
                isRequired: true,
            })
        } if (item === 'DataFreshness' || isOriginRegistration) {
            items.push({
                title: 'Data Freshness',
                content: getModalContent('Data Freshness'),
                isRequired: true,
            })
        } if (item === 'SupportProcessFeedback' || isOriginRegistration) {
            items.push({
                title: 'Support Process / Feedback',
                content: getModalContent('Support Process / Feedback'),
                isRequired: true,
            })
        } if (item === 'UsefulLinks' || isOriginRegistration) {
            items.push({
                title: 'Useful Links',
                content: getModalContent('Useful Links'),
                isRequired: false,
            })  
        } if (item === 'AdditionalDocumentation' || isOriginRegistration) {
            items.push({
                title: 'Additional Documentation',
                content: getModalContent('Additional Documentation'),
                isRequired: false,
            })
        }
        return items;
    }

    return (
        <>
            <div>
                <Form
                    form={form}
                    layout="vertical"
                    fields={[
                        { name: 'name', value: editors.name.current },
                        { name: 'productAccess', value: editors.productAccess.current },
                        { name: 'briefDescription', value: editors.briefDescription.current },
                        { name: 'description', value: editors.description.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            editors[name as string].updateField(value);
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div className="AdditionalFields">
                        {(origin === 'registration' || (item === 'visibility' && !isDocumentationItem && !showDocumentationOnly)) && (
                            <>
                                <Form.Item
                                    name="productAccess"
                                    label={
                                        <CustomFormElementTitle
                                            title="Product visibility in data catalog"
                                            tooltip={
                                                <>
                                                    Product Owners can manage visibility of this product in the Data
                                                    Catalog
                                                    <br />
                                                    <br />
                                                    <div className="list-type-data">
                                                        <ul>
                                                            <li>
                                                                <strong>Private: </strong> Product can only be seen in
                                                                'My Data' by product owners. Product cannot be made
                                                                private if there is an active subscription.
                                                            </li>
                                                            <li>
                                                                <strong>Public: </strong> Product is discoverable
                                                                throughout the Catalog.
                                                            </li>
                                                        </ul>
                                                    </div>
                                                    Submission of the registration form will initiate the approval
                                                    workflow regardless of visibility selection.
                                                </>
                                            }
                                            isRequired
                                        />
                                    }
                                >
                                    <div className="product-access">
                                        <Switch
                                            style={{ backgroundColor: isChecked ? '#196ECF' : '#ADC0D7' }}
                                            checked={isChecked}
                                            onChange={handleProductAccessChange}
                                            disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                        />
                                        <>
                                            <img
                                                src={isChecked ? VisibilityOn : VisibilityOff}
                                                alt={isChecked ? 'visibilty on' : 'visibility off'}
                                                style={{ marginLeft: '12px' }}
                                            />
                                            <span style={{ marginLeft: '8px', fontSize: '16px' }}>
                                                {isChecked ? 'Public' : 'Private'}
                                            </span>
                                        </>
                                    </div>
                                </Form.Item>
                            
                            </> 
                        )}
                        {(origin === 'registration' || (item === 'name' && !isDocumentationItem && !showDocumentationOnly )) && (
                            <>
                                <Form.Item
                                    name="name"
                                    label={
                                        <CustomFormElementTitle
                                            title="Product name"
                                            tooltip={<div>{tooltips.product_form.maininfo.name_tt}</div>}
                                            isRequired
                                        />
                                    }
                                    rules={productNameRules.name}
                                >
                                    <Input
                                        size="large"
                                        className="prod-name-input"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    />
                                </Form.Item>
                            </>
                        )}
                        {(origin === 'registration' || (item === 'description' && !isDocumentationItem && !showDocumentationOnly)) && (
                            <>   
                                <Form.Item
                                    name="briefDescription"
                                    label={
                                        <CustomFormElementTitle
                                            title="Brief product description"
                                            tooltip={<div>{tooltips.product_form.maininfo.brief_desc_tt}</div>}
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.briefDescription}
                                >
                                    <Input.TextArea
                                        onKeyDown={handleInputLimit}
                                        className="brief-description"
                                        maxLength={400}
                                        showCount
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    />
                                </Form.Item>
                            </>
                        )}
                        {/* <Form.Item
                            name="padu"
                            label={
                                <CustomFormElementTitle
                                    title="PADU"
                                    tooltip='<p>Lists the Business capability PADU Rating for the given Data Product.
                                    PADU rating selected should align with rating on
                                    <a href="https://techops.uhg.com" target="_blank" style="color: #1890ff;">https://techops.uhg.com.</a></p>'
                                    optional
                                />
                            }
                        >
                            <ApplicationPadu placeholder="Select PADU" className="new-input-box" />
                        </Form.Item> */}
                        {(origin === 'registration' || (!showDocumentationOnly)) && (
                            <Form.Item
                                label={origin === 'registration' ? (
                                    <CustomFormElementTitle
                                        title="Documentation"
                                        tooltip={<div>{tooltips.product_form.maininfo.description_tt}</div>}
                                        isRequired
                                    />
                                    ) : (<></>)
                                }
                                className="MDEditorField"
                                rules={modifiedProduct?.isDescriptionJson ? formInputRules.descriptionJson : undefined}
                            >
                                {modifiedProduct?.isDescriptionJson ? (
                                <>
                                    {origin === 'registration' && (
                                        <EditorContainer
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                        width={800}
                                        >
                                            <CustomFormEditor
                                            consolidatedValue={editors.description.current}
                                            onChange={handleEditorChange}
                                            showImageSelect={false}
                                            showImageUpload
                                            entityType="dataProduct"
                                            option={origin}
                                            itemProps={itemProps()}
                                            showEditorSection
                                        />
                                    </EditorContainer>
                                    )}
                                    {isDocumentationItem && (
                                        <CustomFormEditor
                                        consolidatedValue={editors.description.current}
                                        onChange={handleEditorChange}
                                        showImageSelect={false}
                                        showImageUpload
                                        entityType="dataProduct"
                                        option={origin}
                                        handleCancel={handleCancel}
                                        handleSubmit={(updatedDescription) => handleSubmit?.(updatedDescription)}
                                        itemProps={itemProps()} 
                                        showEditorSection={false}
                                        />
                                    )}
                                </>
                                ) : (
                                    <div className="prod-desc-box">
                                        <Editor
                                            content={editors.description.current}
                                            onChange={handleEditorChange}
                                            showImageSelect={false}
                                            showImageUpload
                                        />
                                    </div>
                                )}
                            </Form.Item>
                        )}
                    </div>
                    {allowEdit && (
                        <div className="proceed-class" style={isDocumentationItem ? { marginTop: '-240px' } : {}}>
                            <Row>
                                <Col offset={12} span={12} className="proceed-button-class">
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary
                                            baseColor="#0066F5"
                                            htmlType="submit"
                                            id="register-product-first-page-continue"
                                        >
                                            Continue
                                        </NewStyledButton>
                                    )}
                                </Col>
                            </Row>
                        </div>
                    )}
                </Form>
                <Modal
                    visible={modalVisible}
                    keyboard
                    closable
                    onCancel={() => setModalVisible(false)}
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    footer={null}
                >
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <img src={ErrorIcon} alt="error icon" style={{ marginBottom: '8px' }} />
                        <h1 className="modal-title">Private Not Allowed</h1>
                    </div>
                    <p className="modal-content">
                        <strong>{modifiedProduct?.name}</strong> has active subscriptions & cannot be private
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => setModalVisible(false)}
                            size="large"
                            style={{ width: '100px' }}
                            id="register-product-private-modal-ok"
                        >
                            Ok
                        </NewStyledButton>
                    </div>
                </Modal>
            </div>
        </>
    );
};
