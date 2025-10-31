import Editor from '@monaco-editor/react';
import React, { useState } from 'react';
import { Checkbox, Form, Input, Typography } from 'antd';
import styled from 'styled-components';

import { ANTD_GRAY } from '@app/entity/shared/constants';
import { QueryBuilderState } from '@app/entity/shared/tabs/Dataset/Queries/types';
import { Editor as MarkdownEditor } from '@app/entity/shared/tabs/Documentation/components/editor/Editor';
import { RequiredFieldForm } from '../../../../../shared/form/RequiredFieldForm';
import { CheckboxChangeEvent } from 'antd/lib/checkbox';

const Required = styled.span`
    font-family: SimSong;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    letter-spacing: 0%;
    text-align: right;
    color: #ff4d4f;
`;

const Attestation = styled.span`
    font-family: Enterprise Sans VF;
    font-weight: 700;
    font-size: 14px;
    line-height: 22px;
    letter-spacing: 0%;
`;

const AttestationText = styled.span`
    font-family: Enterprise Sans VF;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    letter-spacing: 0%;
`;

const EditorWrapper = styled.div`
    border: 1px solid ${ANTD_GRAY[5]};
    border-radius: 1px;
    background-color: ${ANTD_GRAY[2]};
`;

const StyledEditor = styled(MarkdownEditor)`
    border: 1px solid ${ANTD_GRAY[4.5]};
`;

const QUERY_EDITOR_HEIGHT = '240px';

const QUERY_EDITOR_OPTIONS = {
    minimap: { enabled: false },
    scrollbar: {
        vertical: 'hidden',
        horizontal: 'hidden',
    },
} as any;

type Props = {
    state: QueryBuilderState;
    updateState: (newState: QueryBuilderState) => void;
    form: any;
};

export default function QueryBuilderForm({ state, updateState, form }: Props) {
    const [attested, setAttestation] = useState<boolean>(false);
    const attestRule = () => {
        return attested ? undefined : formInputRules.attestation;
    };

    const queryRule = () => {
        return state.query !== '' ? undefined : formInputRules.query;
    };
    const formInputRules = {
        attestation: [
            {
                required: true,
                message: 'Attestation is required to submit a query.',
                validator: (_, value) => {
                    if (value !== undefined && value === true) {
                        return Promise.resolve();
                    }
                    return Promise.reject(new Error('Please attest to the statement.'));
                },
            },
        ],
        query: [
            {
                required: true,
                message: 'Please enter a query',
                validator: (_, value) => {
                    if (value !== undefined && value !== '') {
                        return Promise.resolve();
                    }
                    return Promise.reject(new Error('Please enter a query.'));
                },
            },
        ],
    };

    const updateQuery = (query) => {
        form.setFieldsValue({ query });
        updateState({
            ...state,
            query,
        });
    };

    const updateTitle = (title) => {
        updateState({
            ...state,
            title,
        });
    };

    const updateDescription = (description) => {
        updateState({
            ...state,
            description,
        });
    };

    function handleAttestation(value: CheckboxChangeEvent): void {
        setAttestation(value?.target?.checked);
    }

    return (
        <Form layout="vertical" form={form}>
            <p>
                <Required>* </Required>
                <Typography.Text strong>Query</Typography.Text>
            </p>
            <Form.Item rules={queryRule()} name="query" valuePropName="value">
                <EditorWrapper>
                    <Editor
                        options={QUERY_EDITOR_OPTIONS}
                        height={QUERY_EDITOR_HEIGHT}
                        defaultLanguage="sql"
                        value={state.query}
                        onChange={(val) => updateQuery(val || '')}
                        className="query-builder-editor-input"
                    />
                </EditorWrapper>
            </Form.Item>
            <Form.Item
                rules={[{ min: 1, max: 500 }]}
                hasFeedback
                label={<Typography.Text strong>Title</Typography.Text>}
            >
                <Input
                    data-testid="query-builder-title-input"
                    autoFocus
                    value={state.title}
                    onChange={(newTitle) => updateTitle(newTitle.target.value)}
                    placeholder="ERModelRelationship Transactions and Users Tables"
                />
            </Form.Item>
            <Form.Item label={<Typography.Text strong>Description</Typography.Text>}>
                <StyledEditor
                    data-testid="query-builder-description-input"
                    doNotFocus
                    content={state.description}
                    onChange={updateDescription}
                />
            </Form.Item>
            <br />
            <Attestation>
                <Required>*</Required> Attestation
            </Attestation>
            <Form.Item name="attestation" rules={attestRule()} valuePropName="checked">
                <Checkbox onChange={(value) => handleAttestation(value)}>
                    <AttestationText>
                        I acknowledge my obligation to ensure that sensitive information is excluded from the SQL query.
                    </AttestationText>
                </Checkbox>
            </Form.Item>
        </Form>
    );
}
