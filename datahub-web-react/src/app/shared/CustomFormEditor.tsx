import { EditOutlined } from '@ant-design/icons';
import { Button, Divider, Modal } from 'antd';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { NewStyledButton } from './styleUtils';
import { Editor } from '../entity/shared/tabs/Documentation/components/editor/Editor';
import { isJsonString } from '../dataforge/shared';

type CustomFormItemProps = {
    title: string;
    content: JSX.Element;
    isRequired?: boolean;
    initialValue?: string;
    onChange: (md: string) => void;
    consolidatedValue: string;
    showEditorSection?: boolean;
    option?: string;
    handleCancel?: () => any | undefined;
    handleSubmit?: (md: string) => void;
    showImageSelect?: boolean;
    showImageUpload?: boolean;
    entityType?: string;
    disabled?: boolean;
};

type CustomItemProps = {
    title: string;
    content: JSX.Element;
    isRequired?: boolean;
    initialValue?: string;
    showImageSelect?: boolean;
    showImageUpload?: boolean;
    entityType?: string;
}

const Required = styled.span`
    color: #ff4d4f;
    font-family: SimSong;
    font-size: 30px;
    font-style: normal;
    font-weight: 400;
    line-height: 28px;
    text-align: left;
    height: 14px;
    padding-left: 10px;
    padding-top: 3px;
    position: absolute;
`;

const Title = styled.p`
    color: rgba(0, 0, 0, 0.85);
    font-family: 'Graphik UHG';
    font-size: 20px;
    font-style: normal;
    font-weight: bold;
    margin: 0px !important;
    line-height: 28px;
    text-align: left;
    height: 14px;
    padding-left: 30px;
`;

const constructSectionJson = (jsonString, newUpdatedValue, title) => {
    // Update the section with the new content and return modified jsonString
    if (!isJsonString(jsonString)) {
        return "";
    }
    const newStr = JSON.parse(jsonString);
    newStr.sections[title] = newUpdatedValue;
    return JSON.stringify(newStr);
}
const extractSection = (jsonString, title) => {
    // Extract the section with title passed from the jsonString
    if (!isJsonString(jsonString)) {
        return "";
    }
    const newStr = JSON.parse(jsonString);
    return newStr.sections[title];
}

const CustomFormItem = (props: CustomFormItemProps): JSX.Element => {
    const { title, isRequired, content, initialValue, disabled, showEditorSection } = props;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [itemValue, setItemValue] = useState(props?.initialValue);
    const [finalItemValue, setFinalItemValue] = useState(props?.initialValue);

    const handleCancelClick = () => {
        props?.handleCancel && props?.handleCancel();
        setItemValue(props?.initialValue);
        setFinalItemValue(props?.initialValue);
        setIsModalOpen(false);
    };

    // for product in line edits
    const productDocumentationItems = ["Overview", "Justification", "BusinessUseCase", "Architecture", "SourceSystemRecord", "AccessGuide", "DataFreshness", "SupportProcessFeedback", "UsefulLinks", "AdditionalDocumentation"];
    const item = props?.option?.replace('-approvals', '')
    useEffect(() => {
        if (productDocumentationItems.includes(item ?? "")) {
            setIsModalOpen(true)  
        }
    }, [props?.option])

    const handleOnChange = (editedFormItem: string) => {
        setItemValue(editedFormItem);
    };

    const handleOnSubmit = () => {
        setFinalItemValue(itemValue);
        props.onChange(constructSectionJson(props.consolidatedValue, itemValue, title));
        setIsModalOpen(false);
        props?.handleSubmit && props?.handleSubmit(constructSectionJson(props.consolidatedValue, itemValue, title));
    };

    return (
        <>
            <div style={{ width: '774px', height: '60px' }}>
                <div style={{ height: 'fit-content' }}>
                    <div className="custom-form-element-title-multi" style={{ justifyContent: 'space-between', width: '700px' }}>
                        {showEditorSection && isRequired && <Required>*</Required>}
                        {showEditorSection && (<Title>{title}</Title>)}
                        {showEditorSection && (
                            <Button
                                type="link"
                                onClick={() => {
                                    setIsModalOpen(true);
                                }}
                                style={{ color: '#0066F5', height: '14px', width: '200px', display: 'inline-block', fontStyle: 'Graphik UHG' }}
                                hidden={disabled}
                            >
                                <EditOutlined />
                                Edit Section
                            </Button>
                         )}

                        <Modal
                            width={888}
                            title={title}
                            open={isModalOpen}
                            okButtonProps={{ hidden: true }}
                            cancelButtonProps={{ hidden: true }}
                            cancelText="Cancel"
                            okText="Submit"
                            onOk={handleOnSubmit}
                            onCancel={handleCancelClick}
                            visible={isModalOpen}
                            footer={null}
                        >
                            {content}
                            <div style={{ height: '500px', border: '1px solid #4B4D4F ', overflow: 'scroll' }}>
                                <Editor
                                    content={itemValue}
                                    onChange={handleOnChange}
                                    showImageSelect={props?.showImageSelect}
                                    showImageUpload={props?.showImageUpload}
                                    entityType={props?.entityType}
                                    allowImagePaste={false}
                                />
                            </div>
                            <footer>
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        width: '75px !important',
                                        paddingLeft: '650px',
                                        paddingTop: '25px',
                                    }}
                                >
                                    <NewStyledButton isPrimary={false} baseColor="#0066F5" onClick={handleCancelClick}>
                                        Cancel
                                    </NewStyledButton>
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        onClick={handleOnSubmit}
                                    >
                                        Submit
                                    </NewStyledButton>
                                </div>
                            </footer>
                        </Modal>
                    </div>
                </div>
            </div>
            {showEditorSection && (<Divider style={{ margin: '5px' }} />)}
            {showEditorSection && (
                <div style={!finalItemValue ? { height: '0px' } : { height: 'fit-content', minHeight: '10px' }}>
                    <Editor
                        content={finalItemValue}
                        readOnly
                        className="modal-editor-style"
                        showImageSelect={props?.showImageSelect}
                        showImageUpload={props?.showImageSelect}
                        allowImagePaste={false}
                    />
                </div>
            )}
        </>
    );
};

interface CustomFormEditorProps {
    itemProps: Array<CustomItemProps>;
    consolidatedValue: string; // Full json
    option?: string
    showEditorSection?: boolean;
    handleCancel?: () => any | undefined;
    handleSubmit?: (md: string) => void;
    onChange: (md: string) => void;
    showImageSelect?: boolean;
    showImageUpload?: boolean;
    entityType?: string;
    disabled?: boolean;
};

export const CustomFormEditor = ({ itemProps, consolidatedValue, showEditorSection, option, handleCancel, handleSubmit, onChange, showImageSelect, showImageUpload, entityType, disabled }: CustomFormEditorProps) => {
    return (
        <>
            {consolidatedValue && itemProps.map((itemProp) => (
                <CustomFormItem
                    title={itemProp.title}
                    content={itemProp.content}
                    isRequired={itemProp?.isRequired}
                    initialValue={extractSection(consolidatedValue, itemProp.title) || ""}
                    onChange={onChange}
                    consolidatedValue={consolidatedValue}
                    option={option}
                    showEditorSection={showEditorSection}
                    handleCancel={handleCancel}
                    handleSubmit={handleSubmit}
                    showImageUpload={showImageUpload}
                    showImageSelect={showImageSelect}
                    entityType={entityType}
                    disabled={disabled}
                />
            ))}
        </>
    );
};
