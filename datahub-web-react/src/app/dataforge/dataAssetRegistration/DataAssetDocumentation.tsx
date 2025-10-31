import { Form, Image, message } from 'antd';
import React, { useContext } from 'react';
import { useParams } from 'react-router';
import styled from 'styled-components';
import { Editor } from '../../entity/shared/tabs/Documentation/components/editor/Editor';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import DataAssetContext, {
    formInputRules,
    useEditedDataAsset,
    useFieldEditor,
    validateDataAsset,
} from './DataAssetContext';
import './DataAssetRegistrationPage.less';
import { CustomFormEditor } from '../../shared/CustomFormEditor';
import { EditorContainer } from '../dataUsageRights/IntendedUse';
const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

type DataAssetDocumentationProps = {
    allowEdit?: boolean;
    onNextClick?: () => any;
    handleCancel?: () => any | undefined;
    origin?: string;
};

export const DataAssetDocumentation = ({
    allowEdit,
    onNextClick,
    handleCancel,
    origin,
}: DataAssetDocumentationProps): JSX.Element => {
    const [form] = Form.useForm();
    const { changeTab } = useContext(DataAssetContext);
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
    };
    const onSubmit = async () => {
        const errors = validateDataAsset(modifiedAsset, 1);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.destroy();
            message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }

        if (!editors.description.current) {
            message.destroy();
            message.error({ content: formInputRules.description[0].message, duration: 2 });
            return;
        }
        onNextClick?.(); // enable tab
        if (origin === 'documentation') {
            changeTab('classifications');
        }
    };
    const { urn } = useParams<{ urn: string }>();
    const handleEditorChange = (editedDescription: string) => {
        editors.description.updateField(editedDescription);
    };

    const modifiedAsset = useEditedDataAsset();
    function getModalContent(modalTitle: string): JSX.Element {
        let paragraph1 = '';
        let listItem1 = '';
        let listItem2 = '';
        let paragraph2 = '';

        switch (modalTitle) {
            case 'Overview':
                paragraph1 =
                    'Provide detailed description to serve as a guide for consumers to determine if the given data asset is the right fit for use. Include as much information as available for user reference.';
                break;
            case 'Business Value/Usage':
                paragraph1 =
                    'Provide a list of the critical business initiatives, processes that the data asset supports.';
                break;
            case 'Advantages':
                paragraph1 =
                    'Provide information related to advantages of the specific data asset compared to other similar data assets related to user needs.';
                break;
            case 'Home Page Link':
                paragraph1 =
                    'Provide link to Home Page at the data asset level. If your asset does not have this information, please provide justification or timeline if it is in progress.';
                break;
            case 'Data Dictionary Link':
                paragraph1 =
                    'Provide link to data dictionary at the data asset level. If your asset does not have this information, provide justification or timeline if it is in progress.';
                break;
            case 'Source Systems / Lineage':
                paragraph1 = 'Provide the data source/s that populates the given data asset.';
                break;
            case 'Data Access and Use':
                paragraph1 =
                    'Provide documentation/link to information on data access protocols (e.g., Secure, Training, Product Subscription).';
                paragraph2 =
                    'Provide documentation related to data use policy covering individual and service accounts (including Data Use and Rights requirements if applicable).';
                break;
            case 'Data Limitations':
                paragraph1 =
                    'Provide information on the various limitations for the specific data asset (e.g., data does not include denied claims).';
                break;
            case 'History (Time Period)':
                paragraph1 =
                    'Provide the earliest date of the data in the asset / oldest data in the asset. This may vary by domain/source.';
                break;
            case 'Data Freshness':
                paragraph1 =
                    'Provide the information related to data latency (e.g., Near real time, history, etc) and refresh schedule (e.g., Daily, monthly, etc). Indicate if the schedule varies by Domain or Subject Area.';
                break;
            case 'Volume/# of lives':
                paragraph1 =
                    'Provide approximate number of unique patients in the asset and if available, the logic used for determination.';
                break;
            case 'Other Useful Links':
                paragraph1 =
                    'Provide Data Asset level information that is valuable for data discovery efforts. For example, data refresh schedules, data asset presentations, etc. Include description and links.';
                break;
            case 'Support Process / Feedback':
                paragraph1 =
                    'Provide link or distribution list for addressing any questions or feedback on the Data asset.';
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

    function isValidJsonString(str: string): boolean {
        try {
            JSON.parse(str);
            return true;
        } catch (e) {
            return false;
        }
    }
    return (
        <>
            <Form
                form={form}
                layout="vertical"
                fields={[{ name: 'description', value: editors.description.current }]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        editors[name as string].updateField(value);
                    });
                }}
                onFinish={onSubmit}
            >
                <div className="AssetAdditionalFields">
                    <Form.Item
                        required
                        label={
                            <CustomFormElementTitle
                                title="Documentation"
                                tooltip="Provide detailed description to serve as a guide for consumers to determine
                                    if the given Data Asset is the right fit for use. Please include as much information
                                    as available for user reference."
                                isRequired
                            />
                        }
                        rules={modifiedAsset?.isDescriptionJson ? formInputRules.descriptionJson : undefined}
                    >
                        <EditorContainer disabled={!allowEdit} width={800}>
                            {modifiedAsset?.isDescriptionJson ? (
                                <CustomFormEditor
                                    consolidatedValue={editors.description.current}
                                    onChange={handleEditorChange}
                                    showImageSelect={false}
                                    showImageUpload
                                    disabled={!allowEdit}
                                    entityType="dataAsset"
                                    showEditorSection
                                    itemProps={[
                                        {
                                            title: 'Overview',
                                            content: getModalContent('Overview'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Business Value/Usage',
                                            content: getModalContent('Business Value/Usage'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Advantages',
                                            content: getModalContent('Advantages'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Home Page Link',
                                            content: getModalContent('Home Page Link'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Data Dictionary Link',
                                            content: getModalContent('Data Dictionary Link'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Source Systems / Lineage',
                                            content: getModalContent('Source Systems / Lineage'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'Data Access and Use',
                                            content: getModalContent('Data Access and Use'),
                                            isRequired: true,
                                        },
                                        {
                                            title: 'Data Limitations',
                                            content: getModalContent('Data Limitations'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'History (Time Period)',
                                            content: getModalContent('History (Time Period)'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'Data Freshness',
                                            content: getModalContent('Data Freshness'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'Volume/# of lives',
                                            content: getModalContent('Volume/# of lives'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'Other Useful Links',
                                            content: getModalContent('Other Useful Links'),
                                            isRequired: false,
                                        },
                                        {
                                            title: 'Support Process / Feedback',
                                            content: getModalContent('Support Process / Feedback'),
                                            isRequired: false,
                                        },
                                    ]}
                                />
                            ) : (
                                <Editor
                                    content={editors.description.current}
                                    readOnly={!allowEdit}
                                    onChange={handleEditorChange}
                                />
                            )}
                        </EditorContainer>
                    </Form.Item>
                </div>
                <div className="button-section-bottom">
                    {origin && origin === 'documentation' && (
                        <div className="button-section-bottom">
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                onClick={() => changeTab('mainInformation')}
                                className="back-button"
                                id="register-data-asset-documentation-back"
                            >
                                Back
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                style={{ float: 'right' }}
                                onClick={onSubmit}
                                id="register-data-asset-documentation-continue"
                            >
                                Continue
                            </NewStyledButton>
                        </div>
                    )}
                    {origin && origin === 'asset-summary' && (
                        <div className="button-section-bottom">
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                id="register-data-asset-documentation-submit"
                            >
                                Submit Changes
                            </NewStyledButton>
                        </div>
                    )}
                </div>
            </Form>
        </>
    );
};
