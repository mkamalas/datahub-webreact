import { Form, Row, message } from 'antd';
import React, { useContext } from 'react';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import DataUsageRightsContext, {
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import { CustomFormEditor } from '../../shared/CustomFormEditor';
import styled from 'styled-components';

type IntendedUseFormProps = {
    setActiveTabKey?: any;
    urn: string;
    readOnly?: boolean;
    displayIntendedUse: boolean;
    onNextClick: () => any;
    handleCancel: () => any;
};

export const EditorContainer = styled.div<{ disabled: any; width: number }>`
    border: 1px solid #595959;
    width: ${(props) => props.width}px;
    height: fit-content;
    ${(props) =>
        props.disabled &&
        `
        color: #00000040;
        background-color: #f5f5f5;
        border-color: #ececec;
        box-shadow: none;
        cursor: not-allowed;
        opacity: 1;
    
    `}
`;

export const IntendedUseForm = ({
    setActiveTabKey,
    urn,
    readOnly,
    displayIntendedUse,
    onNextClick,
    handleCancel,
}: IntendedUseFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const editors = {
        description: useFieldEditor('description'),
    };
    const { updateDUR, changeTab } = useContext(DataUsageRightsContext);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const onSubmit = async () => {
        const errors = validateDataUsageRights(modifiedDataUsageRights, 3);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        if (displayIntendedUse) {
            // setActiveTabKey('intendedUse');
            changeTab('intendedDataUsage');
        }
        onNextClick?.(); // enable tab
    };

    const handleEditorChange = (editedDescription: string) => {
        editors.description.updateField(editedDescription);
    };

    return (
        <div>
            <Form
                form={form}
                layout="vertical"
                onFinish={onSubmit}
                fields={[{ name: 'description', value: editors.description.current }]}
            >
                <Form.Item
                    name="description"
                    label={
                        <div style={{ paddingTop: '60px' }}>
                            <CustomFormElementTitle
                                title="Intended Use of data"
                                tooltip={
                                    "Select the 'edit section' to enter text in each of the designated sections of the intended use of the data"
                                }
                                isRequired
                            />
                        </div>
                    }
                    required
                    rules={formInputRules.descriptionJson}
                >
                    <EditorContainer disabled={readOnly} width={774}>
                        <CustomFormEditor
                            consolidatedValue={editors.description.current}
                            onChange={handleEditorChange}
                            showImageSelect={false}
                            showImageUpload
                            showEditorSection
                            entityType="dfSubscription"
                            disabled={readOnly}
                            itemProps={[
                                {
                                    title: 'Background',
                                    content: modalTextFun('Background'),
                                    isRequired: true,
                                },
                                {
                                    title: 'Business Purpose',
                                    content: modalTextFun('Business Purpose'),
                                    isRequired: true,
                                },
                                {
                                    title: 'Business Value',
                                    content: modalTextFun('Business Value'),
                                    isRequired: true,
                                },
                                {
                                    title: 'Data Segmentation/Filtering',
                                    content: modalTextFun('Data Segmentation/Filtering'),
                                    isRequired: false,
                                },
                            ]}
                        />
                    </EditorContainer>
                </Form.Item>

                {!displayIntendedUse && (
                    <Row className="overview-sec-screen">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            className="RegisterCancel"
                            onClick={handleCancel}
                            id="subscribe-product-intended-data-usage-cancel"
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            className="Next"
                            style={{ marginLeft: '37%' }}
                            id="subscribe-product-intended-data-usage-submit"
                        >
                            Submit
                        </NewStyledButton>
                    </Row>
                )}

                {displayIntendedUse && (
                    <Row style={{ padding: '10px', width: '780px', display: 'flex', justifyContent: 'space-between' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            className="back-button"
                            onClick={() => changeTab('requestOverview')}
                        >
                            Back
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            style={{ float: 'right' }}
                        >
                            Continue
                        </NewStyledButton>
                    </Row>
                )}
            </Form>
        </div>
    );
};

function modalTextFun(modalTitleText: string): JSX.Element {
    let textP1 = '';
    let textList = '';
    let textList2 = '';
    let textP2 = '';
    if (modalTitleText === 'Background') {
        textP1 =
            'Provide background regarding your team and examples of the work your team supports related to this request';
        textList = "Provide details on your team's primary functions";
        textList2 = 'Include specific examples of tasks and projects your team handles';
        textP2 =
            'Example: Our team specializes in data analytics and reporting services for various stakeholders within the organization. We gather, process, and analyze data from multiple sources to generate insights that support decision-making processes. For instance, we recently completed a project where we analyzed customer feedback data to identify key areas for service improvement, resulting in increase in customer satisfaction scores.';
    }
    if (modalTitleText === 'Business Purpose') {
        textP1 = 'Provide the business purpose for the work your team is doing ';
        textList = 'Describe the objectives and expected outcomes of the project.';
        textList2 = 'Explain the significance of the project to the organization and its stakeholders.';
        textP2 =
            "Example: The primary business purpose of our team's work is to enhance operational efficiency and drive business growth through data-driven insights. For example, our recent project involved analyzing sales data to identify trends and opportunities for market expansion";
    }
    if (modalTitleText === 'Business Value') {
        textP1 =
            'Explain how the requested data benefits the beneficiary. Provide examples of how the data requested advances this purpose.';
        textList = 'Clearly articulate the direct benefits to the beneficiaries.';
        textList2 = 'Provide specific examples of past instances where data usage has led to positive outcomes.';
        textP2 =
            'Example: The requested data benefits the beneficiary by enabling more personalized and effective services. For example, access to detailed customer interaction data allows us to tailor our support and marketing efforts to individual needs, resulting in higher customer satisfaction and loyalty.';
    }
    if (modalTitleText === 'Data Segmentation/Filtering') {
        textP1 =
            'Will there be segmenting/filtering of this data to ensure only the relevant populations are being accessed? If so, please explain:';
        textP2 =
            'Example: Yes, we will be segmenting and filtering the data to ensure that only relevant populations are accessed. For instance, when conducting a market analysis, we will filter the data to focus on specific demographics such as age, location, and purchasing behavior to ensure our findings are relevant to the target market';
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
            <p>{textP1}</p>
            {textList && (
                <ul style={{ listStyleType: 'disc', paddingLeft: 20 }}>
                    <li>{textList}</li>
                    <li>{textList2}</li>
                </ul>
            )}
            <p>{textP2}</p>
        </div>
    );
}
