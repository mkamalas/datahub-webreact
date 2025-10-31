import React from 'react';
import { EditOutlined } from '@ant-design/icons';
import { Button, Col, Divider, Row } from 'antd';
import MDEditor from '@uiw/react-md-editor';
import { isJsonString } from '../dataforge/shared';


type CustomReviewFormItemProps = {
    title: string;
    consolidatedValue: string;
    diffFlow?: boolean;
    changes?: string;
    readOnly: boolean;
    onClick: any;
};
type CustomFormItemProps = {
    title: string;
};


const extractSection = (jsonString, title) => {
    if (!isJsonString(jsonString)) {
        return "";
    }

    const newStr = JSON.parse(jsonString);
    return newStr.sections[title];
}

const EditButton = (obj) => {
    return (
        <Button
            type="link"
            onClick={() => {
                obj.onClick(obj.title)
            }}
            style={{ color: '#0066F5', height: '14px', display: 'inline-block', fontStyle: 'Graphik UHG' }}
        >
            <EditOutlined style={{ fontSize: '20px', padding: '20px', paddingLeft: '30px', paddingTop: '10px' }} />
        </Button>
    );
};

//change name
const CustomReviewFormItem = (props: CustomReviewFormItemProps): JSX.Element => {
    const { title, diffFlow, consolidatedValue, changes, readOnly, onClick } = props

    const isDiffFlow = (consolidatedValue || changes) && diffFlow;
    const extractedSection = extractSection(consolidatedValue, title);
    const changesSection = changes ? extractSection(changes, title) : "";

    return (isDiffFlow ?
        <>
            <Row style={{ width: '100%' }} >
                <Col span={4} style={{ fontWeight: 'bold', fontFamily: 'Graphik UHG' }}>
                    {title}
                </Col>
                <Col span={8}>
                    <MDEditor.Markdown source={extractedSection} />
                </Col>
                <Col span={8} offset={1}>
                    {changes && (extractedSection !== changesSection) ? <MDEditor.Markdown source={changesSection} /> : ""}
                </Col>
                <Col span={1} offset={2} style={{ display: 'flex', justifyContent: 'center', textAlign: 'center' }}>
                    {!readOnly && <EditButton onClick={onClick} title={title}/>}
                </Col>
            </Row>
            <Divider />
        </>
        :
        <>
            <Row style={{ width: '100%' }}>
                <Col span={11} style={{ fontWeight: 'bold', fontFamily: 'Graphik UHG' }}>
                    {title}
                </Col>
                <Col span={9}>
                    <MDEditor.Markdown source={extractedSection} />
                </Col>
                <Col span={1} offset={3} style={{ display: 'flex', marginLeft: '9%'}}>
                    {!readOnly && <EditButton onClick={onClick} title={title}/>}
                </Col>
            </Row>
            <Divider />
        </>
    )
}

interface EditorReviewPageProps {
    itemProps: Array<CustomFormItemProps>,
    diffFlow?: boolean;
    changes?: string;
    consolidatedValue: string; //Full json
    onClick?: any;
    readOnly: boolean;
}

export const EditorReviewPage = ({ itemProps, diffFlow, consolidatedValue, changes, onClick = undefined, readOnly }: EditorReviewPageProps) => {
    return (
        <>
        {/* {console.log("EditorReviewPage", consolidatedValue, changes)} */}
            {(consolidatedValue || changes) && itemProps.map((itemProp) => (
                <CustomReviewFormItem
                    title={itemProp.title}
                    diffFlow={diffFlow}
                    consolidatedValue={consolidatedValue}
                    changes={changes}
                    onClick={onClick}
                    readOnly={readOnly}
                />
            ))}
        </>
    )
}
