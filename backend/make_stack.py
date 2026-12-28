"""Build the CloudFormation template; no AWS credentials are included."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
ORIGINS = ["https://bunny-bubble-island.amplify.app", "https://yuxiaochao.github.io"]
ref = lambda v: {"Ref": v}
att = lambda resource, attr: {"Fn::GetAtt": [resource, attr]}
sub = lambda v: {"Fn::Sub": v}
name = "bunny-bubble-island-guest-save"
resources = {
    "Saves": {"Type": "AWS::DynamoDB::Table", "DeletionPolicy": "Retain", "UpdateReplacePolicy": "Retain", "Properties": {
        "TableName": name + "s", "BillingMode": "PAY_PER_REQUEST",
        "AttributeDefinitions": [{"AttributeName": "token_hash", "AttributeType": "S"}],
        "KeySchema": [{"AttributeName": "token_hash", "KeyType": "HASH"}],
        "OnDemandThroughput": {"MaxReadRequestUnits": 20, "MaxWriteRequestUnits": 20},
        "SSESpecification": {"SSEEnabled": True},
        "Tags": [{"Key": "Project", "Value": "bunny-bubble-island"}]}},
    "LogGroup": {"Type": "AWS::Logs::LogGroup", "Properties": {"LogGroupName": "/aws/lambda/" + name, "RetentionInDays": 7}},
    "Role": {"Type": "AWS::IAM::Role", "Properties": {
        "AssumeRolePolicyDocument": {"Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Principal": {"Service": ["lambda.amazonaws.com"]}, "Action": "sts:AssumeRole"}]},
        "Policies": [{"PolicyName": "OnlyGuestSaveTable", "PolicyDocument": {"Version": "2012-10-17", "Statement": [
            {"Effect": "Allow", "Action": ["dynamodb:GetItem", "dynamodb:PutItem"], "Resource": att("Saves","Arn")},
            {"Effect": "Allow", "Action": ["logs:CreateLogStream","logs:PutLogEvents"], "Resource": sub("arn:${AWS::Partition}:logs:${AWS::Region}:${AWS::AccountId}:log-group:/aws/lambda/"+name+":*")}
        ]}}]}},
    "Function": {"Type": "AWS::Lambda::Function", "DependsOn": ["LogGroup"], "Properties": {
        "FunctionName": name, "Runtime": "python3.13", "Handler": "index.handler", "Role": att("Role","Arn"), "MemorySize": 512, "Timeout": 12,
        "Environment": {"Variables": {"TABLE_NAME": ref("Saves")}},
        "Code": {"ZipFile": (root/"guest_save.py").read_text()}, "Tags": [{"Key": "Project", "Value": "bunny-bubble-island"}]}},
    "Api": {"Type": "AWS::ApiGatewayV2::Api", "Properties": {
        "Name": name, "ProtocolType": "HTTP",
        "CorsConfiguration": {"AllowOrigins": ORIGINS, "AllowMethods": ["POST","OPTIONS"], "AllowHeaders": ["content-type","apikey"], "MaxAge": 600}}},
    "Integration": {"Type": "AWS::ApiGatewayV2::Integration", "Properties": {"ApiId": ref("Api"), "IntegrationType": "AWS_PROXY", "IntegrationUri": att("Function","Arn"), "PayloadFormatVersion": "2.0", "TimeoutInMillis": 15000}},
    "LoadRoute": {"Type": "AWS::ApiGatewayV2::Route", "Properties": {"ApiId":ref("Api"), "RouteKey":"POST /rest/rpc/bubble_guest_load","AuthorizationType":"NONE","Target":sub("integrations/${Integration}")}},
    "SaveRoute": {"Type": "AWS::ApiGatewayV2::Route", "Properties": {"ApiId":ref("Api"), "RouteKey":"POST /rest/rpc/bubble_guest_save","AuthorizationType":"NONE","Target":sub("integrations/${Integration}")}},
    "Permission": {"Type": "AWS::Lambda::Permission", "Properties": {"Action":"lambda:InvokeFunction","FunctionName":att("Function","Arn"),"Principal":"apigateway.amazonaws.com","SourceArn":sub("arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/POST/rest/rpc/bubble_guest_*")}},
    "Stage": {"Type":"AWS::ApiGatewayV2::Stage","DependsOn":["LoadRoute","SaveRoute","Permission"],"Properties": {"ApiId":ref("Api"),"StageName":"$default","AutoDeploy":True,"DefaultRouteSettings":{"ThrottlingBurstLimit":6,"ThrottlingRateLimit":3}}}
}
template = {"AWSTemplateFormatVersion": "2010-09-09", "Description": "Bunny Bubble Island guest cloud-save API and isolated storage", "Resources": resources, "Outputs": {"ApiUrl": {"Value": att("Api","ApiEndpoint")}, "TableName": {"Value": ref("Saves")}}}
print(json.dumps(template,ensure_ascii=False,indent=2))
